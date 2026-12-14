// Match the exact triangle runs for the seven props in the village survey.
// worldgen/wain/survey.py checks every corner against the original recipe.
// The ground, the baked atlas and the walking contours remain untouched.
export function retiredWain(key,i,n){
 if(i<5492||i>=34102)return false;
 if(key==='horunka')return n===369799&&i<8036;
 if(key==='medai')return n===462083&&i>=12056&&i<15216;
 return key==='town'&&n===688382&&i>=29362;
}
export const wains=[
 ['horunka',-18.184724,-24.764310,8.3,-.286954,'boards'],
 ['horunka', 27.985812, -6.111890,8.3, .703997,'timber'],
 ['medai',   10.803922,-29.132444,8.8, .480973,'fish'],
 ['medai',  -10.475101,  7.683455,8.8, .157773,'cordage'],
 ['town',     5.582483, 36.826074,15.,-.479538,'flour'],
 ['town',    -6.325281,-36.437189,15.,-.217008,'clock'],
 ['town',    23.305704,-31.746265,15.,-.647008,'dyer']
];
