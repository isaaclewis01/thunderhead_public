// Pip Workshop: lightweight, dependency-free geometry audit and OBJ export.
// Works directly on Three.js BufferGeometry position arrays.
// Checks are diagnostic, not a guarantee of a watertight or animation-ready mesh.
function assertPositions(positions) {
  if (!positions || typeof positions.length !== 'number' || positions.length % 9 !== 0) {
    throw new Error('Expected a non-indexed triangle position array.');
  }
}
function vertexKey(positions, offset, precision) {
  return positions[offset].toFixed(precision) + ',' +
    positions[offset + 1].toFixed(precision) + ',' +
    positions[offset + 2].toFixed(precision);
}
export function quickMetrics(positions) {
  assertPositions(positions);
  let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
  for(let i=0;i<positions.length;i+=3){
    const x=positions[i],y=positions[i+1],z=positions[i+2];
    if(!Number.isFinite(x+y+z))throw new Error('Non-finite vertex coordinate detected.');
    minX=Math.min(minX,x); minY=Math.min(minY,y); minZ=Math.min(minZ,z);
    maxX=Math.max(maxX,x); maxY=Math.max(maxY,y); maxZ=Math.max(maxZ,z);
  }
  return {
    triangles:positions.length/9,
    bounds:{width:maxX-minX,height:maxY-minY,depth:maxZ-minZ},
    min:[minX,minY,minZ],max:[maxX,maxY,maxZ]
  };
}
export function auditMesh(positions, normals=null) {
  const basic=quickMetrics(positions),edges=new Map(),vertices=new Set();
  let tinyFaces=0,zeroAreaFaces=0,backFacingNormals=0;
  const faces=basic.triangles;
  for(let i=0;i<positions.length;i+=9){
    const a=vertexKey(positions,i,4),b=vertexKey(positions,i+3,4),c=vertexKey(positions,i+6,4);
    vertices.add(a); vertices.add(b); vertices.add(c);
    for(const [p,q] of [[a,b],[b,c],[c,a]]){
      const edge=p<q?p+'|'+q:q+'|'+p;
      edges.set(edge,(edges.get(edge)||0)+1);
    }
    const ux=positions[i+3]-positions[i],uy=positions[i+4]-positions[i+1],uz=positions[i+5]-positions[i+2];
    const vx=positions[i+6]-positions[i],vy=positions[i+7]-positions[i+1],vz=positions[i+8]-positions[i+2];
    const cx=uy*vz-uz*vy,cy=uz*vx-ux*vz,cz=ux*vy-uy*vx;
    const area2=Math.hypot(cx,cy,cz);
    if(area2<2e-7)tinyFaces++;
    if(area2<2e-11)zeroAreaFaces++;
    if(normals && normals.length===positions.length && area2>2e-11){
      const nx=normals[i]+normals[i+3]+normals[i+6],ny=normals[i+1]+normals[i+4]+normals[i+7],nz=normals[i+2]+normals[i+5]+normals[i+8];
      if(cx*nx+cy*ny+cz*nz<0)backFacingNormals++;
    }
  }
  let boundaryEdges=0,nonManifoldEdges=0;
  for(const count of edges.values()){
    if(count===1)boundaryEdges++;
    if(count>2)nonManifoldEdges++;
  }
  return {...basic,estimatedUniqueVertices:vertices.size,boundaryEdges,nonManifoldEdges,tinyFaces,zeroAreaFaces,backFacingNormals,
    warning:'Approximate edge matching at 4 decimal places; validate exported assets again in Blender.'};
}
export function toOBJ(positions, objectName='pip_anatomy_study') {
  assertPositions(positions);
  const seen=new Map(),lines=['# Pip Workshop export; modeling units are arbitrary','o '+objectName],faces=[];
  for(let i=0;i<positions.length;i+=9){
    const idx=[];
    for(let j=0;j<9;j+=3){
      const p=i+j,key=vertexKey(positions,p,5);
      let value=seen.get(key);
      if(value===undefined){
        value=seen.size+1;seen.set(key,value);
        lines.push('v '+positions[p].toFixed(5)+' '+positions[p+1].toFixed(5)+' '+positions[p+2].toFixed(5));
      }
      idx.push(value);
    }
    if(idx[0]!==idx[1]&&idx[1]!==idx[2]&&idx[2]!==idx[0])faces.push('f '+idx.join(' '));
  }
  return lines.concat(faces).join('\n')+'\n';
}
