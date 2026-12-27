"""Denoise a Cycles render, outside Blender.

Ubuntu's Blender is built without OpenImageDenoise, so `use_denoising` raises
and every bit of noise has to be bought with samples. Noise is the most
expensive thing in this project: it costs render time, and then it costs
again in file size, because noise does not compress.

OIDN is on PyPI as a wheel with the library inside. It cannot run in Blender,
whose Python is 3.12 while the system's is 3.13, so numpy's C extension will
not load across the two. Hence a separate step: Blender writes linear EXRs,
this denoises them, Blender tone-maps the result.

Albedo and normal are passed as guides. Without them a denoiser cannot tell
a noisy speckle from real texture and smooths both.
"""
import os, sys

import numpy as np
import OpenEXR
import oidn

# opencv-python-headless is built without OpenEXR, so it silently fails to
# read a Cycles pass. The OpenEXR package reads it directly.


def read(path):
    with OpenEXR.File(path) as f:
        ch = f.channels()
        key = 'RGB' if 'RGB' in ch else next(iter(ch))
        px = np.asarray(ch[key].pixels, dtype=np.float32)
    if px.ndim == 2:
        px = np.dstack([px] * 3)
    return np.ascontiguousarray(px[:, :, :3])


def write(path, arr):
    header = {'compression': OpenEXR.ZIP_COMPRESSION, 'type': OpenEXR.scanlineimage}
    with OpenEXR.File(header, {'RGB': np.ascontiguousarray(arr, dtype=np.float32)}) as f:
        f.write(path)


def _squash(x):
    """Reinhard: HDR into 0..1, reversibly.

    This binding of OIDN exposes only SetSharedFilterImage - there is no way
    to set the hdr flag, so the filter expects values in 0..1 and a linear
    render with a 200 W emitter in it is nowhere near that. x/(1+x) is
    monotonic, so nothing is lost and the inverse puts the highlights back
    exactly where they were.
    """
    return x / (1.0 + x)


def _unsquash(y):
    return y / np.clip(1.0 - y, 1e-6, None)


def denoise(colour, albedo=None, normal=None):
    dev = oidn.NewDevice()
    oidn.CommitDevice(dev)
    colour = np.ascontiguousarray(_squash(np.clip(colour, 0, None)), dtype=np.float32)
    out = np.zeros_like(colour)
    h, w = colour.shape[:2]
    f = oidn.NewFilter(dev, 'RT')
    oidn.SetSharedFilterImage(f, 'color', colour, oidn.FORMAT_FLOAT3, w, h)
    if albedo is not None:
        oidn.SetSharedFilterImage(f, 'albedo', albedo, oidn.FORMAT_FLOAT3, w, h)
    if normal is not None:
        oidn.SetSharedFilterImage(f, 'normal', normal, oidn.FORMAT_FLOAT3, w, h)
    oidn.SetSharedFilterImage(f, 'output', out, oidn.FORMAT_FLOAT3, w, h)
    oidn.CommitFilter(f)
    oidn.ExecuteFilter(f)
    err = oidn.GetDeviceError(dev)
    if err and err[0] != 0:
        raise SystemExit(f'denoiser: {err}')
    return _unsquash(np.clip(out, 0.0, 1.0 - 1e-6))


def main(stem, out):
    colour = read(f'{stem}-colour.exr')
    albedo = read(f'{stem}-albedo.exr') if os.path.exists(f'{stem}-albedo.exr') else None
    normal = read(f'{stem}-normal.exr') if os.path.exists(f'{stem}-normal.exr') else None
    clean = denoise(colour, albedo, normal)
    write(out, clean)
    before = float(np.mean(np.abs(np.diff(_squash(np.clip(colour, 0, None)), axis=0))))
    after = float(np.mean(np.abs(np.diff(_squash(np.clip(clean, 0, None)), axis=0))))
    print(f'denoised {colour.shape[1]}x{colour.shape[0]}  '
          f'roughness {before:.5f} -> {after:.5f}  ({before / max(after, 1e-9):.1f}x smoother)')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
