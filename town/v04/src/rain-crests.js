// A capillary train follows the water over the little ledges and out
// of the tile. The argument is the release epoch of this parcel, in s.
// These three frequencies are resolved even at the 20 Hz movement cap.
export const rainCrests=`
float rainCrest(float age){
 float a=31.36*age+.81*sin(7.02*age);
 return .61*sin(a+.83)+.29*sin(44.7*age+.38)+.18*cos(19.2*age-.872);
}
`;
