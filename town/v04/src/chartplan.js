// One north-up sheet and four detailed strips on a single 4096² atlas.
// cartography.py reads this JSON literal to lay out the sheets, verify
// their joins and check that callouts match the physical landmarks.
// Each row is [leftPx, topPx, pixels/m, west, north, widthM, heightM].
export const chartPlan = {
  "size": 4096,
  "regions": [
    [8, 8, 2, -496, 796, 992, 1040],
    [8, 2120, 8, -207, 92, 448, 242],
    [2008, 8, 8, -38, 340, 80, 260],
    [2664, 8, 8, -22, 588, 86, 260],
    [3368, 8, 8, 2, 796, 88, 228]
  ],
  "callouts": {
    "wayside": [[28.17,531.25,"野積みの石垣",-1],[45.291,530.35,"風見の標石",1]],
    "rise": [[29.792,725.2,"街への道しるべ",-1],[48.291,719,"旅人の休憩所",1]]
  }
};
