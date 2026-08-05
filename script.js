import {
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
} from "./helpers.js";

const c = document.getElementById("display");
const ctx = c.getContext("2d");

c.width = window.innerWidth;
c.height = window.innerHeight;

// Camera variables
let camPos = {
  x: 0,
  y: 0,
  z: 0,
};
let camPitch = -50;
let camYaw = 0;
let camRotMat = [];
let viewMatrix = [];
let camPitchRads;
let camYawRads;

// Player variables
let playerPos = {
  x: 0,
  y: 0,
  z: 0,
};
let playerDir = {
  x: 0,
  y: 0,
  z: 0,
};
const playerWidth = 10;
const playerHeight = 30;
const playerColor = "yellow";
let pov = 3; // 1 = 1st person, 3 = 3rd person
let camDistFromPlayer = 150; // in 3rd person mode
let playerYVelocity = 0;
let gravity = 0.1;
let jumpForce = 4;
let touchingGround = false;

// Display variables
let fov = 90;
let nearPlaneZ = 0.01;
let movementSpeed = 1.1;
let turningSpeed = 1.5; // for arrow key turning
let canonViewVolumeWidth = fov * 2;
let canonViewVolumeHeight =
  window.innerHeight * (canonViewVolumeWidth / window.innerWidth);
let mouseSensitivity = 25; // 0-100

// Light variables
let maxBrightness = 1;
let maxDarkness = 0.85;
// Light sources have position, brightness, and movement properties (in the beginning). a light source's "brightness" is the radius in units it illuminates
let lightSources = [
  {
    position: [playerPos.x + 10, playerPos.y, playerPos.z],
    brightness: 500,
    movement: [0, 1, [playerPos.x, playerPos.y, playerPos.z]],
  },
];
let brightnessMultiplier = 1; // each light source has an individual brightness, but this multiplies that individual brightness

// Setting values for sliders in "Options"
const optionsAndInfoDisplayEl = document.getElementById("options-and-info");

const fovSliderEl = document.getElementById("fov-slider");
fovSliderEl.value = fov;

const turningSpeedSliderEl = document.getElementById("turning-speed-slider");
turningSpeedSliderEl.value = turningSpeed;

// prettier-ignore
const mouseSensitivitySliderEl = document.getElementById("mouse-sensitivity-slider");
mouseSensitivitySliderEl.value = mouseSensitivity;

// prettier-ignore
const camDistFromPlayerSliderEl = document.getElementById('cam-distance-from-player-slider');
camDistFromPlayerSliderEl.value = camDistFromPlayer;

// Info elements
const camPosInfoEl = document.getElementById("camera-position-info");
const camPitchInfoEl = document.getElementById("camera-pitch-info");
const camYawInfoEl = document.getElementById("camera-yaw-info");
const playerPosInfoEl = document.getElementById("player-position-info");

// Slider value elements
const fovSliderValueEl = document.getElementById("fov-slider-value");
// prettier-ignore
const turningSpeedSliderValueEl = document.getElementById("turning-speed-slider-value");
// prettier-ignore
const mouseSensitivitySliderValueEl = document.getElementById("mouse-sensitivity-slider-value");
// prettier-ignore
const camDistFromPlayerSliderValue = document.getElementById('cam-distance-from-player-slider-value');

// Points and vertices
let worldPoints = [];

// triangles have verticies and color properties (in the beginning)
let triangles = [];

// prisms (used in collision detection) contain topY, bottomY, rightX, leftX, nearZ, and farZ
let prisms = [];

const createPrism = function (
  topY,
  bottomY,
  rightX,
  leftX,
  nearZ,
  farZ,
  color,
  isPlayer = false,
) {
  const firstWorldPointIndex = worldPoints.length;
  worldPoints.push([leftX, topY, farZ]); // 1
  worldPoints.push([rightX, topY, farZ]); // 2
  worldPoints.push([leftX, topY, nearZ]); // 3
  worldPoints.push([rightX, topY, nearZ]); // 4
  worldPoints.push([leftX, bottomY, farZ]); // 5
  worldPoints.push([rightX, bottomY, farZ]); // 6
  worldPoints.push([leftX, bottomY, nearZ]); // 7
  worldPoints.push([rightX, bottomY, nearZ]); // 8

  const triangleVerticies = [
    // Top triangles
    [1, 0, 2],
    [1, 2, 3],
    // Bottom triangles
    [4, 7, 6],
    [4, 5, 7],
    // Right triangles
    [0, 6, 2],
    [0, 4, 6],
    // Left triangles
    [3, 7, 5],
    [3, 5, 1],
    // Near triangles
    [3, 2, 6],
    [3, 6, 7],
    // Far triangles
    [0, 5, 4],
    [0, 1, 5],
  ];

  triangleVerticies.forEach((triVerts) =>
    triangles.push({
      verticies: triVerts.map((v) => v + firstWorldPointIndex),
      color: color,
    }),
  );

  if (!isPlayer) prisms.push([topY, bottomY, rightX, leftX, nearZ, farZ]);
};
createPrism(-50, -70, 40, -40, -40, 40, "red");
createPrism(-20, -40, 10, -10, 105, 125, "green");
createPrism(50, -50, 50, -50, 180, 200, "blue");
createPrism(70, 50, -70, -90, 250, 270, "purple");
createPrism(120, 100, -70, -90, 270, 290, "pink");
createPrism(170, 150, -70, -90, 290, 310, "aqua");
createPrism(210, 190, 0, -50, 250, 300, "grey");
createPrism(270, 250, -20, -70, 250, 300, "grey");
createPrism(330, 310, -10, -50, 250, 300, "brown");
createPrism(400, 330, 0, -10, 250, 300, "brown");
createPrism(400, 330, 80, 70, 250, 300, "chartreuse");
createPrism(400, 330, 150, 140, 250, 300, "aquamarine");
createPrism(410, 405, 210, 205, 305, 310, "black");
createPrism(430, 425, 250, 245, 265, 270, "grey");
createPrism(450, 445, 290, 285, 305, 310, "white");
createPrism(300, 290, 100, 50, 200, 350, "skyblue");
createPrism(300, 290, 200, 100, 200, 350, "skyblue");
createPrism(300, 290, 300, 200, 200, 350, "skyblue");
createPrism(300, 290, 400, 300, 200, 350, "skyblue");
createPrism(300, 290, 500, 400, 200, 350, "skyblue");
createPrism(460, 455, 302, 300, 225, 270, "orange");
createPrism(460, 455, 302, 300, 180, 225, "orange");
createPrism(460, 455, 300, 250, 178, 180, "orange");
createPrism(460, 455, 250, 248, 135, 180, "orange");
createPrism(460, 455, 250, 248, 90, 135, "orange");
createPrism(460, 455, 302, 300, 0, 45, "orange");
createPrism(460, 455, 302, 300, -45, 0, "orange");
createPrism(460, 455, 300, 250, -47, -45, "orange");
createPrism(460, 455, 300, 250, -127, -125, "orange");
createPrism(460, 455, 252, 250, -170, -127, "orange");
createPrism(460, 455, 252, 250, -215, -170, "orange");
createPrism(360, 350, 250, 150, 90, 180, "navy");
createPrism(360, 350, 250, 150, 0, 90, "navy");
createPrism(360, 350, 250, 150, -90, 0, "navy");
createPrism(360, 350, 250, 150, -180, -90, "navy");
createPrism(360, 350, 350, 250, 90, 180, "navy");
createPrism(360, 350, 350, 250, 0, 90, "navy");
createPrism(360, 350, 350, 250, -90, 0, "navy");
createPrism(360, 350, 350, 250, -180, -90, "navy");
createPrism(360, 350, 180, 150, 180, 200, "navy");
createPrism(470, 460, 320, 280, -290, -270, "gold");
createPrism(495, 485, 320, 280, -310, -290, "gold");
createPrism(570, 560, 320, 280, -290, -270, "gold");
createPrism(645, 635, 320, 280, -270, -250, "gold");
createPrism(645, 635, 200, 130, -270, -250, "limegreen");
createPrism(645, 635, 200, 130, -170, -160, "chartreuse");
createPrism(645, 635, 200, 130, -80, -50, "indigo");
createPrism(720, 710, 200, 185, -80, -50, "khaki");
createPrism(720, 710, 140, 125, -80, -50, "khaki");
createPrism(760, 710, 150, 140, -80, -50, "khaki");
createPrism(560, 550, 210, 130, -60, 0, "lavender");
createPrism(560, 550, 210, 130, -120, -60, "lavender");
createPrism(560, 550, 210, 130, -160, -120, "lavender");
createPrism(560, 550, 210, 130, -200, -160, "lavender");
createPrism(560, 550, 210, 130, -240, -200, "lavender");
createPrism(790, 780, 200, 130, -170, -160, "chartreuse");
createPrism(840, 780, -50, -175, -115, -105, "black");
createPrism(840, 780, -75, -85, -200, -115, "black");
createPrism(900, 840, -50, -175, -115, -105, "black");
createPrism(900, 840, -75, -85, -200, -115, "black");
createPrism(630, 620, -120, -150, -250, -70, "turquoise");
createPrism(630, 620, -90, -120, -250, -70, "turquoise");
createPrism(630, 620, -60, -90, -250, -70, "turquoise");
createPrism(630, 620, -30, -60, -250, -70, "turquoise");
createPrism(630, 620, 0, -30, -250, -70, "turquoise");
createPrism(630, 620, 30, 0, -250, -70, "turquoise");
createPrism(790, 780, 50, 40, -160, -150, "red");
createPrism(790, 780, -50, -60, -160, -150, "orange");
createPrism(790, 780, -50, -60, -80, -70, "yellow");
createPrism(790, 780, -140, -150, -80, -70, "green");
createPrism(790, 780, -215, -225, -115, -105, "blue");
createPrism(790, 780, -140, -150, -160, -150, "indigo");
createPrism(790, 780, -140, -150, -250, -240, "violet");
createPrism(790, 750, -250, -300, -415, -320, "gold");
createPrism(790, 750, -200, -250, -415, -320, "gold");
createPrism(790, 750, -150, -200, -415, -320, "gold");
createPrism(790, 750, -100, -150, -415, -320, "gold");
createPrism(790, 750, -50, -100, -415, -320, "gold");
createPrism(790, 750, 0, -50, -415, -320, "gold");
createPrism(790, 750, -250, -300, -510, -415, "gold");
createPrism(790, 750, -200, -250, -510, -415, "gold");
createPrism(790, 750, -150, -200, -510, -415, "gold");
createPrism(790, 750, -100, -150, -510, -415, "gold");
createPrism(790, 750, -50, -100, -510, -415, "gold");
createPrism(790, 750, 0, -50, -510, -415, "gold");
createPrism(790, 750, -250, -300, -605, -510, "gold");
createPrism(790, 750, -200, -250, -605, -510, "gold");
createPrism(790, 750, -150, -200, -605, -510, "gold");
createPrism(790, 750, -100, -150, -605, -510, "gold");
createPrism(790, 750, -50, -100, -605, -510, "gold");
createPrism(790, 750, 0, -50, -605, -510, "gold");
createPrism(790, 750, -250, -300, -700, -605, "gold");
createPrism(790, 750, -200, -250, -700, -605, "gold");
createPrism(790, 750, -150, -200, -700, -605, "gold");
createPrism(790, 750, -100, -150, -700, -605, "gold");
createPrism(790, 750, -50, -100, -700, -605, "gold");
createPrism(790, 750, 0, -50, -700, -605, "gold");

const createPlayer = function (initialPlayerCreation) {
  if (!initialPlayerCreation) {
    worldPoints = worldPoints.slice(0, -8);
    triangles = triangles.slice(0, -12);
  }
  createPrism(
    playerPos.y + playerHeight / 2,
    playerPos.y - playerHeight / 2,
    playerPos.x + playerWidth / 2,
    playerPos.x - playerWidth / 2,
    playerPos.z - playerWidth / 2,
    playerPos.z + playerWidth / 2,
    playerColor,
    true,
  );
};
createPlayer(true);

// Detect keypresses
let keysPressed = {};
window.addEventListener("keydown", function (e) {
  keysPressed[e.key.toLowerCase()] = true;

  // Show/Hide options and info display when C pressed
  if (keysPressed.c) {
    optionsAndInfoDisplayEl.classList.toggle("hidden");
  }
  // Exit pointer lock when E pressed
  if (keysPressed.e) {
    this.document.exitPointerLock();
  }
  // Close instructions when Z pressed
  if (keysPressed.z) {
    this.document.getElementById("instructions").style.display = "none";
  }
  if (keysPressed["1"]) {
    pov = 1;
  }
  if (keysPressed["3"]) {
    pov = 3;
  }
});
window.addEventListener("keyup", function (e) {
  keysPressed[e.key.toLowerCase()] = false;
});
// Lock pointer
window.addEventListener("click", function (e) {
  if (e.target === this.document.body) {
    c.requestPointerLock();
  }
});
// turn camera using mouse movements
document.addEventListener("mousemove", function (e) {
  if (document.pointerLockElement !== null) {
    camPitch -= e.movementY * 0.005 * mouseSensitivity;
    camPitch = clamp(camPitch, -89.9, 89.9);

    camYaw += e.movementX * 0.005 * mouseSensitivity;
  }
});

////////////////////////////////////////////////////////////////////
// STEP 1: FIND VIEW MATRIX
////////////////////////////////////////////////////////////////////

// Changes camPitch and camYaw based on user inputs
const turnCamera = function () {
  if (keysPressed.arrowup) {
    camPitch += turningSpeed;
  }
  if (keysPressed.arrowdown) {
    camPitch -= turningSpeed;
  }
  if (keysPressed.arrowright) {
    camYaw += turningSpeed;
  }
  if (keysPressed.arrowleft) {
    camYaw -= turningSpeed;
  }
  camPitch = clamp(camPitch, -89.9, 89.9);
};

// Finds the camera's rotation matrix based on the camPitch and the camYaw
const findCameraRotationMatrix = function () {
  camPitchRads = camPitch * (Math.PI / 180);
  camYawRads = camYaw * (Math.PI / 180);
  const pitchMatrix = [
    [1, 0, 0],
    [0, Math.cos(camPitchRads), Math.sin(camPitchRads)],
    [0, -Math.sin(camPitchRads), Math.cos(camPitchRads)],
  ];
  const yawMatrix = [
    [Math.cos(camYawRads), 0, Math.sin(camYawRads)],
    [0, 1, 0],
    [-Math.sin(camYawRads), 0, Math.cos(camYawRads)],
  ];

  camRotMat = multiply3x3Matrices(yawMatrix, pitchMatrix);
  return camRotMat;
};

// Moves the player according to collision
const calculateCollision = function (collisionDirection) {
  touchingGround = false;
  prisms.forEach((prism) => {
    const prismCenter = [
      prism[3] + (prism[2] - prism[3]) / 2,
      prism[1] + (prism[0] - prism[1]) / 2,
      prism[4] + (prism[5] - prism[4]) / 2,
    ];
    const prismWidth = prism[2] - prism[3];
    const prismHeight = prism[0] - prism[1];
    const prismDepth = prism[5] - prism[4];

    const isIntersectingX =
      Math.abs(playerPos.x - prismCenter[0]) < playerWidth / 2 + prismWidth / 2;
    const isIntersectingY =
      Math.abs(playerPos.y - prismCenter[1]) <
      playerHeight / 2 + prismHeight / 2;
    const isIntersectingZ =
      Math.abs(playerPos.z - prismCenter[2]) < playerWidth / 2 + prismDepth / 2;
    if (isIntersectingX && isIntersectingY && isIntersectingZ) {
      switch (collisionDirection) {
        case "x":
          if (playerDir.x === 1) {
            playerPos.x = prismCenter[0] - prismWidth / 2 - playerWidth / 2;
          }
          if (playerDir.x === -1) {
            playerPos.x = prismCenter[0] + prismWidth / 2 + playerWidth / 2;
          }
          break;
        case "y":
          if (playerDir.y === 1) {
            playerPos.y = prismCenter[1] - prismHeight / 2 - playerHeight / 2;
          }
          if (playerDir.y === -1) {
            playerPos.y = prismCenter[1] + prismHeight / 2 + playerHeight / 2;
            touchingGround = true;
          }
          playerYVelocity = 0;
          break;
        case "z":
          if (playerDir.z === 1) {
            playerPos.z = prismCenter[2] - prismDepth / 2 - playerWidth / 2;
          }
          if (playerDir.z === -1) {
            playerPos.z = prismCenter[2] + prismDepth / 2 + playerWidth / 2;
          }
          break;
      }
    }
  });
};

// Changes the playerPos based on user inputs
const movePlayer = function () {
  // i dont understand this but its ok :D
  const relativeCamYawRads = (90 - camYaw) * (Math.PI / 180);

  let prevX = playerPos.x;
  let prevY = playerPos.y;
  let prevZ = playerPos.z;
  playerYVelocity -= gravity;
  playerPos.y += playerYVelocity;
  if (prevY < playerPos.y) playerDir.y = 1;
  if (prevY > playerPos.y) playerDir.y = -1;
  if (prevY === playerPos.y) playerDir.y = 0;
  calculateCollision("y");
  if (keysPressed[" "] && touchingGround) {
    playerYVelocity = jumpForce;
  }
  if (playerPos.y < -1000) {
    playerPos = {
      x: 0,
      y: 0,
      z: 0,
    };
    camPitch = -50;
    camYaw = 0;
  }

  if (keysPressed.w) {
    playerPos.x += movementSpeed * Math.cos(relativeCamYawRads);
  }
  if (keysPressed.a) {
    playerPos.x += -movementSpeed * camRotMat[0][0];
  }
  if (keysPressed.d) {
    playerPos.x += movementSpeed * camRotMat[0][0];
  }
  if (keysPressed.s) {
    playerPos.x += -movementSpeed * Math.cos(relativeCamYawRads);
  }
  if (prevX < playerPos.x) playerDir.x = 1;
  if (prevX > playerPos.x) playerDir.x = -1;
  if (prevX === playerPos.x) playerDir.x = 0;
  calculateCollision("x");

  if (keysPressed.a) {
    playerPos.z += -movementSpeed * camRotMat[2][0];
  }
  if (keysPressed.d) {
    playerPos.z += movementSpeed * camRotMat[2][0];
  }
  if (keysPressed.w) {
    playerPos.z += movementSpeed * Math.sin(relativeCamYawRads);
  }
  if (keysPressed.s) {
    playerPos.z += -movementSpeed * Math.sin(relativeCamYawRads);
  }
  if (prevZ < playerPos.z) playerDir.z = 1;
  if (prevZ > playerPos.z) playerDir.z = -1;
  if (prevZ === playerPos.z) playerDir.z = 0;
  calculateCollision("z");
};

// Changes camera position based on playerPos
const moveCamera = function () {
  if (pov === 1) {
    camPos = {
      x: playerPos.x,
      y: playerPos.y + playerHeight / 2,
      z: playerPos.z,
    };
  }
  if (pov === 3) {
    // idfk why this works
    const relativeCamYawRads = (270 - camYaw) * (Math.PI / 180);
    const relativeCamPitchRads = (360 - camPitch) * (Math.PI / 180);
    camPos = {
      x:
        Math.cos(relativeCamYawRads) *
          Math.cos(relativeCamPitchRads) *
          camDistFromPlayer +
        playerPos.x,
      y: Math.sin(relativeCamPitchRads) * camDistFromPlayer + playerPos.y,
      z:
        Math.sin(relativeCamYawRads) *
          Math.cos(relativeCamPitchRads) *
          camDistFromPlayer +
        playerPos.z,
    };
  }
};

// Finds the camera matrix based on the orientation and position of the camera
const findCameraMatrix = function () {
  // Sets playerPitch and playerYaw
  turnCamera();

  const cameraRotationMatrix = findCameraRotationMatrix();

  movePlayer();

  moveCamera();

  // Once the camera's x, y, and z positions have been set in moveCamera(), find the translation vector.
  const translationVector = [camPos.x, camPos.y, camPos.z];
  return [
    ...cameraRotationMatrix.map((rotMatRow, i) => [
      ...rotMatRow,
      translationVector[i],
    ]),
    [0, 0, 0, 1],
  ];
};

// Finds the inverse of the camera matrix, which is the view matrix
const findViewMatrix = function (camMatrix) {
  // c is the camera matrix
  const camRotationMatrix = camMatrix.slice(0, 3).map((row) => row.slice(0, 3));
  const transposedCamRotMat = transpose3x3Matrix(camRotationMatrix);
  const newTranslationVector = multiplyVectorByMatrix(
    scaleMatrixByScalar(transposedCamRotMat, -1),
    [camPos.x, camPos.y, camPos.z],
  );
  return [
    ...transposedCamRotMat.map((row, i) => [...row, newTranslationVector[i]]),
    [0, 0, 0, 1],
  ];
};

////////////////////////////////////////////////////////////////////
// STEP 2: CONVERT WORLD POINTS TO CAMERA POINTS
////////////////////////////////////////////////////////////////////

// Converts all the world points to camera points
const convertListOfWorldPointsToCamPoints = function (worldPoints) {
  return worldPoints.map((worldPoint) =>
    multiplyVectorByMatrix(viewMatrix, [...worldPoint, 1]),
  );
};

////////////////////////////////////////////////////////////////////
// STEP 3: BACKFACE CULLING (plus converting the list of camera points into triangle objects)
////////////////////////////////////////////////////////////////////

// Filters the triangles based on whether or not they face the camera
const backfaceCullTriangles = function (camPoints) {
  return triangles
    .map((triangle) => {
      return {
        verticies: triangle.verticies.map((v) => camPoints[v]),
        color: triangle.color,
      };
    })
    .flatMap((triangle) => {
      // The triangle is already in camera coords, so the direction to the triangle is just the coords of the centroid of the triangle
      const surfaceNormal = findSurfaceNormalOfTriangle(triangle);
      const directionToTriangle = findCentroidOfTriangle(triangle);
      if (dotProduct(surfaceNormal, directionToTriangle) < 0) {
        // surfaceNormal and triangleCentroid are used later in the lighting calculation, which is why we also store them
        triangle.surfaceNormal = surfaceNormal;
        triangle.centroid = directionToTriangle;
        return triangle;
      } else {
        return [];
      }
    });
};

////////////////////////////////////////////////////////////////////
// STEP 4: DEPTH ORDERING
////////////////////////////////////////////////////////////////////

// This orders the triangles by depth
const orderTrianglesByDepth = function (culledTriangles) {
  return culledTriangles.sort((t1, t2) => {
    // const t1VerticiesDistFromCam = t1.verticies.map((v) => getVectorLength(v));
    // const t2VerticiesDistFromCam = t2.verticies.map((v) => getVectorLength(v));
    // return (
    //   Math.max(...t2VerticiesDistFromCam) - Math.max(...t1VerticiesDistFromCam)
    // );

    return (
      Math.max(...t2.verticies.map((v) => v[2])) -
      Math.max(...t1.verticies.map((v) => v[2]))
    );

    // return getVectorLength(t2.centroid) - getVectorLength(t1.centroid);
  });
};

////////////////////////////////////////////////////////////////////
// STEP 5: CLIP TRIANGLES AGAINST THE NEAR PLANE
////////////////////////////////////////////////////////////////////

// Clips a 3d line segment with two endpoints against the near plane
const clip3DLineSegmentAgainstNearPlane = function (p1, p2) {
  // "a" is in front of the near plane, "b" is behind the near plane, and needs to be clipped.
  let [a, b] = [p1, p2].sort((a, b) => b[2] - a[2]);
  const t = (a[2] - nearPlaneZ) / (a[2] - b[2]);
  let clippedPointX = a[0] + t * (b[0] - a[0]);
  let clippedPointY = a[1] + t * (b[1] - a[1]);
  let clippedPointZ = nearPlaneZ;

  // Determines if p1 and p2 swapped, and returns "a" and clippedPoint in that order correctly.
  if (p2[2] - p1[2] < 0) {
    return [a, [clippedPointX, clippedPointY, clippedPointZ]];
  } else {
    return [[clippedPointX, clippedPointY, clippedPointZ], a];
  }
};
// Loops over the 3d triangles and clips (against the near plane) the line segments that need clipping.
const clipAll3DTrianglesAgainstNearPlane = function (depthOrderedTriangles) {
  return depthOrderedTriangles
    .map((triangle) => {
      // This gets the new EDGES of the triangle
      /* For example: 
    [
      [[startPt1], [endPt1]], 
      [[startPt2], [endPt2]], 
      [[startPt3], [endPt3]]
    ] 
    */
      const newEdges = triangle.verticies.map((v, i, vCoords) => {
        const currentVertex = v;
        const nextVertex = i === 2 ? vCoords[0] : vCoords[i + 1];

        // If one of the endpoint's z-coordinate is less than the nearPlaneZ, then clip
        if (xor(currentVertex[2] <= nearPlaneZ, nextVertex[2] <= nearPlaneZ)) {
          return clip3DLineSegmentAgainstNearPlane(currentVertex, nextVertex);
        }
        // If both vertices are behind the near plane, return neither
        if (currentVertex[2] <= nearPlaneZ && nextVertex[2] <= nearPlaneZ) {
          return [];
        }
        // If both vertices are in front of near plane, then return both unchanged
        if (currentVertex[2] >= nearPlaneZ && nextVertex[2] >= nearPlaneZ) {
          return [currentVertex, nextVertex];
        }
      });

      // We convert the edges of the triangle back into the vertex coordinates of the triangle

      triangle.verticies = [
        ...new Set(newEdges.flat().map(JSON.stringify)),
      ].flatMap((coord) => {
        // Checks if the triangle has no edges remaining due to them being clipped
        if (coord === undefined) return [];
        return [JSON.parse(coord)];
      });
      return triangle;
    })
    .filter((clippedTriangle) => clippedTriangle.verticies.length > 0);
};

////////////////////////////////////////////////////////////////////
// STEP 6: CALCULATE LIGHTING
////////////////////////////////////////////////////////////////////

// Takes a triangle and outputs the lighting color of that triangle
const calculateLightingForTriangle = function (triangle) {
  let curLightingColor = 0;
  lightSources.forEach((lightSource, i) => {
    const directionToTriangle = lightSource.camSpacePos.map(
      (lightSourceCoord, i) => lightSourceCoord - triangle.centroid[i],
    );
    let lightingFromCurLightSource = dotProduct(
      triangle.surfaceNormal,
      normalizeVector(directionToTriangle),
    );
    lightingFromCurLightSource = (lightingFromCurLightSource + 1) / 2; // put in range of 0-1
    lightingFromCurLightSource *= clamp(
      1 -
        getVectorLength(directionToTriangle) /
          (lightSource.brightness * brightnessMultiplier),
      0,
      1,
    ); // farther from the light source = less bright
    lightingFromCurLightSource = lightingFromCurLightSource * 2 - 1; // put in range of -1 to 1
    lightingFromCurLightSource *=
      lightingFromCurLightSource <= 0 ? maxDarkness : maxBrightness;

    if (i === 0) {
      curLightingColor = lightingFromCurLightSource;
      return;
    }

    if (curLightingColor < lightingFromCurLightSource) {
      curLightingColor = lightingFromCurLightSource;
    }
  });

  curLightingColor =
    curLightingColor <= 0
      ? `rgba(0, 0, 0, ${Math.abs(curLightingColor)})`
      : `rgba(255, 255, 255, ${curLightingColor})`;
  return curLightingColor;
};
const moveLightSource = function (lightSource) {
  const [pitchChange, yawChange, centerOfRotation] = lightSource.movement;
  let pitchRads = pitchChange * (Math.PI / 180);
  let yawRads = yawChange * (Math.PI / 180);
  const pitchMatrix = [
    [1, 0, 0],
    [0, Math.cos(pitchRads), Math.sin(pitchRads)],
    [0, -Math.sin(pitchRads), Math.cos(pitchRads)],
  ];
  const yawMatrix = [
    [Math.cos(yawRads), 0, Math.sin(yawRads)],
    [0, 1, 0],
    [-Math.sin(yawRads), 0, Math.cos(yawRads)],
  ];
  if (lightSource.rotatedWorldSpacePos === undefined) {
    lightSource.rotatedWorldSpacePos = lightSource.position.map(
      (coord, i) => coord - centerOfRotation[i],
    );
  }
  const lightSourceRotMat = multiply3x3Matrices(yawMatrix, pitchMatrix);
  // if (lightSource.brightness === 700)
  //   console.log(lightSourceRotMat, lightSource.rotatedWorldSpacePos);

  lightSource.rotatedWorldSpacePos = multiplyVectorByMatrix(
    lightSourceRotMat,
    lightSource.rotatedWorldSpacePos,
  );
  lightSource.translatedWorldSpacePos = lightSource.rotatedWorldSpacePos.map(
    (coord, i) => coord + centerOfRotation[i],
  );

  return lightSource;
};
// Takes all the triangles and calculates the lighting of all of them
const calculateLightingForTriangles = function (clippedTriangles) {
  lightSources = lightSources.map((lightSource) => {
    lightSource = moveLightSource(lightSource);
    lightSource.camSpacePos = multiplyVectorByMatrix(viewMatrix, [
      ...lightSource.translatedWorldSpacePos,
      1,
    ]).slice(0, 3);
    return lightSource;
  });
  const lightedTriangles = clippedTriangles.map((triangle) => {
    triangle.lightingColor = calculateLightingForTriangle(triangle);
    return triangle;
  });
  return lightedTriangles;
};
// Finds the depth orders of the light sources and inserts them into the triangles array to be rendered
const findDepthOrdersOfLightSources = function (lightedTriangles) {
  const remainingLightSources = lightSources.flatMap((ls) => {
    if (ls.camSpacePos[2] <= nearPlaneZ) return [];
    ls.depthOrderedYet = false;
    ls.objectType = "light source";
    return [ls];
  });
  const finalRenderedObjects = [];
  lightedTriangles.forEach((triangle) => {
    remainingLightSources.forEach((ls) => {
      if (
        !ls.depthOrderedYet &&
        getVectorLength(ls.camSpacePos) >
          Math.max(...triangle.verticies.map((v) => getVectorLength(v)))
      ) {
        finalRenderedObjects.push(ls);
        ls.depthOrderedYet = true;
      }
    });
    triangle.objectType = "triangle";
    finalRenderedObjects.push(triangle);
  });
  remainingLightSources.forEach((ls) => {
    if (!ls.depthOrderedYet) {
      finalRenderedObjects.push(ls);
    }
  });
  return finalRenderedObjects;
};

////////////////////////////////////////////////////////////////////
// STEP 7: PROJECT INTO HTML CANVAS
////////////////////////////////////////////////////////////////////

// Converts a single 3d camera point into raster space
const convertPointToRasterSpace = function (point) {
  // Convert to screen space
  // x' = Fx/z
  // y' = Fy/z
  const pointInScreenSpace = [
    (fov * point[0]) / point[2],
    (fov * point[1]) / point[2],
  ];
  // Convert to NDC space
  const pointInNDCSpace = [
    (pointInScreenSpace[0] + canonViewVolumeWidth / 2) / canonViewVolumeWidth,
    (pointInScreenSpace[1] + canonViewVolumeHeight / 2) / canonViewVolumeHeight,
  ];
  // Convert to raster space
  const rasterizedX = pointInNDCSpace[0] * window.innerWidth;
  const rasterizedY = (1 - pointInNDCSpace[1]) * window.innerHeight;
  return [rasterizedX, rasterizedY];
};
// Converts all the objects to raster space
const convertAllObjectsToRasterSpace = function (objects) {
  return objects.map((object) => {
    if (object.objectType === "triangle") {
      object.verticies = object.verticies.map((vertex) =>
        convertPointToRasterSpace(vertex),
      );
      return object;
    }
    if (object.objectType === "light source") {
      object.rasterizedPos = convertPointToRasterSpace(object.camSpacePos);
      return object;
    }
  });
};
// Takes the rasterized coordinates of a triangle and renders it to the canvas
const renderRasterizedTriangleOnHTMLCanvas = function (triangle, color) {
  if (triangle.verticies.length === 0) return;
  ctx.fillStyle = color;

  // Render rasterized triangles
  ctx.beginPath();
  ctx.moveTo(triangle.verticies[0][0], triangle.verticies[0][1]);

  for (let j = 1; j < triangle.verticies.length; j++) {
    ctx.lineTo(triangle.verticies[j][0], triangle.verticies[j][1]);
  }

  ctx.closePath();
  ctx.fill();
};

// Draw given light source
const drawLightSource = function (rastPos) {
  ctx.fillStyle = "yellow";
  ctx.filter = "blur(8px)";
  ctx.beginPath();
  ctx.arc(rastPos[0], rastPos[1], 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.filter = "none";
};

// Main function
// Takes points from NDC space and projects them onto the HTML canvas!
const rasterizeAllObjects = function (finalRenderedObjects) {
  // Clear canvas
  ctx.fillStyle = "#2B2B2B";
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

  // Converts triangles to raster space
  const rasterizedObjects =
    convertAllObjectsToRasterSpace(finalRenderedObjects);

  // Project each triangle
  rasterizedObjects.forEach((object, i) => {
    if (object.objectType === "triangle") {
      renderRasterizedTriangleOnHTMLCanvas(object, object.color);
      renderRasterizedTriangleOnHTMLCanvas(object, object.lightingColor);
    }
    if (object.objectType === "light source") {
      drawLightSource(object.rasterizedPos);
    }
  });
};

// Render loop
const renderLoop = function () {
  // Change values (if there were any changes)
  fov = +document.getElementById("fov-slider").value;
  turningSpeed = +turningSpeedSliderEl.value;
  mouseSensitivity = +mouseSensitivitySliderEl.value;
  camDistFromPlayer = +camDistFromPlayerSliderEl.value;

  fovSliderValueEl.textContent = `FOV (${fov}): `;
  turningSpeedSliderValueEl.textContent = `Turning Speed (${turningSpeed}): `;
  mouseSensitivitySliderValueEl.textContent = `Mouse Sensitivity (${mouseSensitivity}): `;
  camDistFromPlayerSliderValue.textContent = `Camera Distance from Player in 3rd Person (${camDistFromPlayer}): `;

  camPosInfoEl.textContent = `Camera position: X: ${camPos.x.toFixed(1)} | Y: ${camPos.y.toFixed(1)} | Z: ${camPos.z.toFixed(1)}`;
  camPitchInfoEl.textContent = `Camera pitch rotation: ${camPitch.toFixed(1)}`;
  camYawInfoEl.textContent = `Camera yaw rotation: ${camYaw.toFixed(1)}`;
  playerPosInfoEl.textContent = `Player position: X: ${playerPos.x.toFixed(1)} | Y: ${playerPos.y.toFixed(1)} | Z: ${playerPos.z.toFixed(1)}`;

  // Step 1: Find view matrix
  viewMatrix = findViewMatrix(findCameraMatrix());

  lightSources[0].position = [playerPos.x + 20, playerPos.y, playerPos.z];
  lightSources[0].movement = [0, 1, [playerPos.x, playerPos.y, playerPos.z]];
  createPlayer(false);

  // Step 2: Convert all points in world space to camera space
  const camPoints = convertListOfWorldPointsToCamPoints(worldPoints);

  // Step 3: Backface culling (plus convert list of camPoints into triangle objects)
  const culledTriangles = backfaceCullTriangles(camPoints);

  // Step 4: This orders the triangles by depth
  const depthOrderedTriangles = orderTrianglesByDepth(culledTriangles);

  // Step 5: Clip triangles against the near plane
  const clippedTriangles = clipAll3DTrianglesAgainstNearPlane(
    depthOrderedTriangles,
  );

  // Step 6: calculate lighting
  const lightedTriangles = calculateLightingForTriangles(clippedTriangles);
  // this includes all the rendered objects, including the light sources
  const finalRenderedObjects = findDepthOrdersOfLightSources(lightedTriangles);

  // Step 6: Converts the culled, clipped, depth ordered, and lit 3d triangles into screen space, then into NDC space, then into raster space, then draws those rasterized triangles on the canvas
  rasterizeAllObjects(finalRenderedObjects);

  requestAnimationFrame(renderLoop);
};
renderLoop();
