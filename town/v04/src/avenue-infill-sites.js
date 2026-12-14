// Measured from the town pack by worldgen/avenue-infill/survey.mjs. Do not
// edit by hand: run the survey again when the pack moves a store room or a
// tree, and the check beside it will say which rows changed.
// Each flank is a store room at an end of the covered market. The pose is
// the store room's own, with the first scale negative where the open side
// is the room's -X. 'lamp' is where a shop's wall lantern stands out of the
// wall: along the wall from..to, height from..to, and its reach. Only the
// east avenue is dressed by default.
export const flanks=[{"id":"north-west","instance":0,"pose":[-15.5079,57.8761,0,0,0,0.130526,0.991445,1,1,1],"tint":[1,1,1],"lamp":null},
 {"id":"west-north","instance":11,"pose":[-59.1801,9.3732,0,0,0,0.649448,0.760406,-1,1,1],"tint":[1,1,1],"lamp":[10.671,11.013,1.449,1.996,0.203]},
 {"id":"west-south","instance":12,"pose":[-59.1801,-9.3732,0,0,0,0.760406,0.649448,1,1,1],"tint":[1,1,1],"lamp":[10.637,11.053,1.393,1.991,0.388]},
 {"id":"south-west","instance":23,"pose":[-15.5079,-57.8761,0,0,0,0.991445,0.130526,-1,1,1],"tint":[1,1,1],"lamp":null},
 {"id":"south-east","instance":24,"pose":[15.5079,-57.8761,0,0,0,0.991445,-0.130526,1,1,1],"tint":[1,1,1],"lamp":null},
 {"id":"east-south","instance":35,"pose":[59.1801,-9.3732,0,0,0,0.760406,-0.649448,-1,1,1],"tint":[1,1,1],"lamp":[10.584,10.999,2.036,2.904,0.287]},
 {"id":"east-north","instance":36,"pose":[59.1801,9.3732,0,0,0,0.649448,-0.760406,1,1,1],"tint":[1,1,1],"lamp":null},
 {"id":"north-east","instance":47,"pose":[15.5079,57.8761,0,0,0,0.130526,-0.991445,-1,1,1],"tint":[1,1,1],"lamp":null}];
// Avenue trees standing in the paving: foot, top of the stone under it and
// the scale of the grate that clears the roots. Trees whose kerb would lie
// across the gutter, a lamp, a tub or a hedge are left as they are.
export const pits=[[63.4,-5.84,0.022,1.01],
 [63.4,5.84,0.023,1.1],
 [69.8,-5.46,0.043,0.96],
 [69.8,5.46,0.043,0.95]];
