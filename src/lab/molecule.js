/* The plan of Bawar's Lab is the structural formula of sumatriptan succinate,
   drawn to scale and then built.

   Sumatriptan is 1-[3-[2-(dimethylamino)ethyl]-1H-indol-5-yl]-N-methyl-
   methanesulfonamide, C14H21N3O2S. Its skeleton is an indole - a six-membered
   benzene ring fused to a five-membered pyrrole ring - carrying two arms:
   a dimethylaminoethyl chain at C3, and a methanesulfonamide at C5.

   The succinate, C4H6O4, is NOT bonded to it. The drug is a salt: the amine
   takes a proton and the succinate carries the matching negative charge, so
   the two drift as separate ions. The campus says so - the succinate is a
   separate pavilion across water, facing the building but never touching it.

   Positions below are in bond lengths, laid out as a chemist would draw it:
   a regular hexagon and a regular pentagon sharing the C3a-C7a edge, every
   bond the same length, every angle correct. BOND turns that into metres.    */

export const BOND = 26;        // metres between the centres of two atoms
export const FLOOR = 4.2;      // metres, floor to floor

/* e: element.  p: [x, y] in the drawing.  f: floors.  r: plan radius, metres.
   s: sides of the prism.  n: what the volume is, in the finished building.   */
export const ATOMS = {
  /* --- indole, the benzene ring: the heart of the campus --------------- */
  C4:  { e:'C', p:[ 0.000,-1.000], f: 6, r:10.5, s:6, n:'South block and the main entrance' },
  C5:  { e:'C', p:[-0.866,-0.500], f: 7, r:10.5, s:6, n:'West block, where the sulfonamide wing leaves' },
  C6:  { e:'C', p:[-0.866, 0.500], f: 6, r:10.5, s:6, n:'North-west block' },
  C7:  { e:'C', p:[ 0.000, 1.000], f: 6, r:10.5, s:6, n:'North block' },
  C7a: { e:'C', p:[ 0.866, 0.500], f: 9, r:11.5, s:6, n:'Fusion tower, north lift core' },
  C3a: { e:'C', p:[ 0.866,-0.500], f: 9, r:11.5, s:6, n:'Fusion tower, south lift core' },

  /* --- indole, the pyrrole ring: the five-storey atrium ---------------- */
  N1:  { e:'N', p:[ 1.817, 0.809], f: 8, r:10.0, s:8, n:'Nitrogen tower, bronze' },
  C2:  { e:'C', p:[ 2.405, 0.000], f: 7, r:10.0, s:6, n:'East block' },
  C3:  { e:'C', p:[ 1.817,-0.809], f: 7, r:10.0, s:6, n:'East block, where the amine wing leaves' },

  /* --- the dimethylaminoethyl arm, off C3 ------------------------------ */
  B1:  { e:'C', p:[ 2.126,-1.760], f: 3, r: 7.0, s:6, n:'Link' },
  B2:  { e:'C', p:[ 3.104,-1.968], f: 3, r: 7.0, s:6, n:'Link' },
  NB:  { e:'N', p:[ 3.413,-2.919], f: 6, r: 9.5, s:8, n:'The amine - this is where the proton sits' },
  M1:  { e:'C', p:[ 4.391,-3.127], f: 2, r: 6.5, s:6, n:'Methyl pavilion' },
  M2:  { e:'C', p:[ 2.744,-3.662], f: 2, r: 6.5, s:6, n:'Methyl pavilion' },

  /* --- the methanesulfonamide arm, off C5 ------------------------------ */
  S1:  { e:'C', p:[-1.732,-1.000], f: 3, r: 7.0, s:6, n:'Link' },
  SS:  { e:'S', p:[-1.732,-2.000], f: 7, r:10.5, s:4, n:'The sulfur - graphite, four-square' },
  O1:  { e:'O', p:[-0.832,-2.000], f: 2, r: 7.5, s:0, n:'Oxygen dome' },
  O2:  { e:'O', p:[-2.632,-2.000], f: 2, r: 7.5, s:0, n:'Oxygen dome' },
  NS:  { e:'N', p:[-2.598,-2.500], f: 4, r: 8.5, s:8, n:'Sulfonamide nitrogen' },
  M3:  { e:'C', p:[-2.598,-3.500], f: 2, r: 6.5, s:6, n:'Methyl pavilion' },

  /* --- succinate: the other ion, across the water ---------------------- */
  K1:  { e:'C', p:[-1.500,-6.000], f: 3, r: 8.0, s:6, n:'Carboxylate end' },
  K2:  { e:'C', p:[-0.634,-6.500], f: 2, r: 7.0, s:6, n:'Succinate spine' },
  K3:  { e:'C', p:[ 0.232,-6.000], f: 2, r: 7.0, s:6, n:'Succinate spine' },
  K4:  { e:'C', p:[ 1.098,-6.500], f: 3, r: 8.0, s:6, n:'Carboxylate end' },
  P1:  { e:'O', p:[-2.366,-6.500], f: 1, r: 6.0, s:0, n:'Oxygen dome' },
  P2:  { e:'O', p:[-1.500,-5.000], f: 1, r: 6.0, s:0, n:'Oxygen dome' },
  P3:  { e:'O', p:[ 1.964,-6.000], f: 1, r: 6.0, s:0, n:'Oxygen dome' },
  P4:  { e:'O', p:[ 1.098,-7.500], f: 1, r: 6.0, s:0, n:'Oxygen dome' },
};

/* [from, to, order]. Order 2 is drawn as twin parallel bridges, which is how
   a chemist draws a double bond and how the campus reads it.                */
export const BONDS = [
  ['C4','C5',2], ['C5','C6',1], ['C6','C7',2], ['C7','C7a',1], ['C7a','C3a',2], ['C3a','C4',1],
  ['C7a','N1',1], ['N1','C2',1], ['C2','C3',2], ['C3','C3a',1],
  ['C3','B1',1], ['B1','B2',1], ['B2','NB',1], ['NB','M1',1], ['NB','M2',1],
  ['C5','S1',1], ['S1','SS',1], ['SS','O1',2], ['SS','O2',2], ['SS','NS',1], ['NS','M3',1],
  ['K1','K2',1], ['K2','K3',1], ['K3','K4',1], ['K1','P1',2], ['K1','P2',1], ['K4','P3',2], ['K4','P4',1],
];

/* The named wings, for the labels. */
export const PARTS = [
  { at:'C7a', t:'Indole core',  d:'Benzene fused to pyrrole. Nine floors at the two fusion towers, five around the atrium.' },
  { at:'N1',  t:'The atrium',   d:'The pyrrole ring encloses it: five sides, five floors, the lift at its heart.' },
  { at:'NB',  t:'Amine wing',   d:'Dimethylaminoethyl. The proton sits here, which is what makes the salt.' },
  { at:'SS',  t:'Sulfonamide wing', d:'Methanesulfonamide: a four-square graphite block with two oxygen domes.' },
  { at:'K3',  t:'Succinate pavilion', d:'The other ion. Never touching the building - a salt is two separate ions.' },
  { at:'C4',  t:'Entrance',     d:'The avenue arrives from the south, between the water and the parterres.' },
];
