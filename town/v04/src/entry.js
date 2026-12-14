// The build wraps this entry once. A worker executes the same release
// without another network fetch, including when installed as a single file.
// No camera, DOM, WebGL or texture startup happens on the mesh thread.
if(typeof document==='undefined')import('./mesh-worker.js').then(m=>m.listen());
else import('./walk.js');
