const multiply3x3Matrices = function (m1, m2) {
  // m1 * m2 = apply transformation m2 then transformation m1
  return [
    [
      m1[0][0] * m2[0][0] + m1[0][1] * m2[1][0] + m1[0][2] * m2[2][0],
      m1[0][0] * m2[0][1] + m1[0][1] * m2[1][1] + m1[0][2] * m2[2][1],
      m1[0][0] * m2[0][2] + m1[0][1] * m2[1][2] + m1[0][2] * m2[2][2],
    ],
    [
      m1[1][0] * m2[0][0] + m1[1][1] * m2[1][0] + m1[1][2] * m2[2][0],
      m1[1][0] * m2[0][1] + m1[1][1] * m2[1][1] + m1[1][2] * m2[2][1],
      m1[1][0] * m2[0][2] + m1[1][1] * m2[1][2] + m1[1][2] * m2[2][2],
    ],
    [
      m1[2][0] * m2[0][0] + m1[2][1] * m2[1][0] + m1[2][2] * m2[2][0],
      m1[2][0] * m2[0][1] + m1[2][1] * m2[1][1] + m1[2][2] * m2[2][1],
      m1[2][0] * m2[0][2] + m1[2][1] * m2[1][2] + m1[2][2] * m2[2][2],
    ],
  ];
};

const transpose3x3Matrix = function (m) {
  return [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]],
  ];
};

const scaleMatrixByScalar = function (m, s) {
  return m.map((row) => row.map((entry) => entry * s));
};

const multiplyVectorByMatrix = function (m, v) {
  return m.map((row) => row.reduce((acc, cur, j) => acc + cur * v[j], 0));
};

const xor = (a, b) => !a === b || a === !b;

const getVectorLength = function (vector) {
  return Math.sqrt(vector[0] ** 2 + vector[1] ** 2 + vector[2] ** 2);
};

const normalizeVector = function (vector) {
  const length = getVectorLength(vector);
  return [vector[0] / length, vector[1] / length, vector[2] / length];
};

const findSurfaceNormalOfTriangle = function (triangle) {
  const [p1, p2, p3] = triangle.verticies;
  // Edges of triangle (as vectors)
  // v = p2-p1
  // w = p3-p1
  const [w, v] = [
    [p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]],
    [p3[0] - p1[0], p3[1] - p1[1], p3[2] - p1[2]],
  ];
  const [vx, vy, vz] = v;
  const [wx, wy, wz] = w;
  // prettier-ignore
  const cross = [
    vy * wz - vz * wy, 
    vz * wx - vx * wz, 
    vx * wy - vy * wx
  ];
  /* The reason why we negate the result of the cross product is because we're using a left hand coordinate system, while the cross product always obeys the right hand rule. In a right hand coordinate system, the z increases TOWARD the viewer, and cameras in graphics engines typically look down the -z-axis (in the same direction as the -z axis). However, this is a left hand coordinate system, where z increases AWAY from the viewer, and the camera looks down the +z axis. We defined our triangle's points to be counterclockwise when facing toward the viewer, but "toward the viewer" is different depending on the coordinate system:
  Right-handed toward viewer: +z (since forward/away is -z)
  Left-handed toward viewer: -z (since forward/away is +z)
  Since the cross product always obeys the right hand rule, if we define the triangles as "counterclockwise (outward) toward the viewer", the right hand rule will yield the result that aligns with "outward" in the right hand coordinate system, which is opposite the "outward" in the left hand coordinate system. So, that is why we flip the cross product, to get the true surface normal when the triangles are defined as "counterclockwise (outward) toward the viewer" and in a left hand coordinate system.
  */
  return normalizeVector(cross);
  // An alternate solution instead of negating the cross product would be crossing "w" with "v", instead of "v" with "w", since it also mirrors the cross product.
};

const dotProduct = function (v, w) {
  return v.reduce((acc, cur, i) => acc + cur * w[i], 0);
};

const findCentroidOfTriangle = function (triangle) {
  return triangle.verticies[0].map((coord, i) => {
    return (coord + triangle.verticies[1][i] + triangle.verticies[2][i]) / 3;
  });
};

const clamp = function (n, min, max) {
  if (n > max) return max;
  if (n < min) return min;
  return n;
};

export {
  multiply3x3Matrices,
  transpose3x3Matrix,
  scaleMatrixByScalar,
  multiplyVectorByMatrix,
  xor,
  getVectorLength,
  normalizeVector,
  findSurfaceNormalOfTriangle,
  dotProduct,
  findCentroidOfTriangle,
  clamp,
};
