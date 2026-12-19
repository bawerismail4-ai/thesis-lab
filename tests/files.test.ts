import { describe, expect, it } from 'vitest';
import { formatBytes, nameForMime, safeUrl } from '../src/ui/files';

describe('links typed into a record', () => {
  it('opens ordinary web links', () => {
    expect(safeUrl('https://doi.org/10.1016/j.ijpharm.2020.119', )).toBe('https://doi.org/10.1016/j.ijpharm.2020.119');
    expect(safeUrl(' http://example.org/a ')).toBe('http://example.org/a');
    expect(safeUrl('mailto:supervisor@uni.edu')).toBe('mailto:supervisor@uni.edu');
    expect(safeUrl('www.sciencedirect.com/x')).toBe('https://www.sciencedirect.com/x');
    expect(safeUrl('10.1016/j.ijpharm.2020.119')).toBe('https://doi.org/10.1016/j.ijpharm.2020.119');
  });

  it('refuses anything that could run code or read a file', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('JavaScript:alert(1)')).toBeNull();
    expect(safeUrl('data:text/html,<script>bad()</script>')).toBeNull();
    expect(safeUrl('file:///etc/passwd')).toBeNull();
    expect(safeUrl('   ')).toBeNull();
  });
});

describe('photo names', () => {
  it('matches the name to what was really stored', () => {
    expect(nameForMime('gel.HEIC', 'image/jpeg')).toBe('gel.jpg');
    expect(nameForMime('gel.png', 'image/jpeg')).toBe('gel.jpg');
    expect(nameForMime('gel.png', 'image/png')).toBe('gel.png'); // kept as it is
    expect(nameForMime('scan.pdf', 'application/pdf')).toBe('scan.pdf');
  });

  it('shows sizes people can read', () => {
    expect(formatBytes(900)).toBe('900 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(3_500_000)).toBe('3.3 MB');
  });
});
