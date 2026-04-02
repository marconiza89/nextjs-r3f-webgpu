"use client";

import { useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three/webgpu";
import {
  uniform,
  float,
  vec3,
  attribute,
  positionLocal,
  sin,
  cos,
  clamp,
  length,
  max,
} from "three/tsl";

const TABLE_W = 10;
const TABLE_L = 10;
const BLADE_COUNT = 100000;
const BLADE_HEIGHT = 0.4;
const BLADE_WIDTH = 0.0075;

const MOUSE_RADIUS = 1.0;
const FLATTEN_RADIUS = 0.15;

export function Grass({ bladeCount = BLADE_COUNT }: { bladeCount?: number }) {
  const timeU = useMemo(() => uniform(0.0), []);
  // Mouse world position (x, z) — default far off-field so no influence at start
  const mousePosU = useMemo(() => uniform(new THREE.Vector2(9999, 9999)), []);

  const grassMesh = useMemo(() => {
    const geo = new THREE.PlaneGeometry(BLADE_WIDTH, BLADE_HEIGHT, 1, 3);
    geo.translate(0, BLADE_HEIGHT / 2, 0);

    const offsets = new Float32Array(BLADE_COUNT * 2);
    const seeds = new Float32Array(BLADE_COUNT);
    const scales = new Float32Array(BLADE_COUNT);
    const rotations = new Float32Array(BLADE_COUNT);

    for (let i = 0; i < BLADE_COUNT; i++) {
      offsets[i * 2] = (Math.random() - 0.5) * TABLE_W;
      offsets[i * 2 + 1] = (Math.random() - 0.5) * TABLE_L;
      seeds[i] = Math.random() * Math.PI * 2;
      scales[i] = 0.7 + Math.random() * 0.6;
      rotations[i] = Math.random() * Math.PI;
    }

    geo.setAttribute("aOffset", new THREE.InstancedBufferAttribute(offsets, 2));
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 1));
    geo.setAttribute("aScale", new THREE.InstancedBufferAttribute(scales, 1));
    geo.setAttribute("aRotY", new THREE.InstancedBufferAttribute(rotations, 1));

    const mat = new THREE.MeshStandardNodeMaterial();
    mat.color = new THREE.Color("#c8d4b0");
    mat.roughness = 0.9;
    mat.side = THREE.DoubleSide;
    mat.alphaTest = 0.5;

    // Instance attributes
    const aOff = attribute("aOffset", "vec2");
    const aSeed = attribute("aSeed", "float");
    const aScale = attribute("aScale", "float");
    const aRotY = attribute("aRotY", "float");

    const lp = positionLocal.toVar();

    // Height factor: 0 at base, 1 at tip
    const hf = clamp(lp.y.div(BLADE_HEIGHT), 0.0, 1.0);

    // Y-axis rotation (blade facing)
    const cosR = cos(aRotY);
    const sinR = sin(aRotY);
    const rx = lp.x.mul(cosR);
    const rz = lp.x.mul(sinR);

    // Wind
    const t = timeU;
    const windX = sin(t.mul(1.5).add(aSeed).add(aOff.x.mul(0.3)))
      .mul(0.12)
      .add(sin(t.mul(0.8).add(aSeed.mul(2.0)).add(aOff.y.mul(0.4))).mul(0.08));
    const windZ = windX.mul(0.5);

    // --- Mouse influence (fully GPU, TSL uniform) ---
    // diff: vector from mouse to blade in XZ plane
    const diff = aOff.sub(mousePosU);
    const dist = length(diff);

    // Smooth linear falloff within MOUSE_RADIUS
    const influence = clamp(
      float(1.0).sub(dist.div(float(MOUSE_RADIUS))),
      0.0,
      1.0
    );
    // Flatten blades very close to mouse
    const flattenAmount = clamp(
      float(1.0).sub(dist.div(float(FLATTEN_RADIUS))),
      0.0,
      1.0
    ).mul(0.95);

    // Push direction: blades bend away from mouse
    const safeDist = max(dist, float(0.001));
    const mouseBendX = diff.x.div(safeDist).mul(influence).mul(1.4);
    const mouseBendZ = diff.y.div(safeDist).mul(influence).mul(1.4);

    // Total bend
    const totalBendX = windX.add(mouseBendX);
    const totalBendZ = windZ.add(mouseBendZ);

    // Apply shear proportional to height
    const shearedX = rx.add(totalBendX.mul(hf).mul(BLADE_HEIGHT));
    const shearedZ = rz.add(totalBendZ.mul(hf).mul(BLADE_HEIGHT));

    // Scale Y with flatten
    const scaledY = lp.y.mul(aScale).mul(float(1.0).sub(flattenAmount));

    mat.positionNode = vec3(
      shearedX.add(aOff.x),
      scaledY,
      shearedZ.add(aOff.y)
    );

    const mesh = new THREE.InstancedMesh(geo, mat, BLADE_COUNT);
    const identity = new THREE.Matrix4();
    for (let i = 0; i < BLADE_COUNT; i++) {
      mesh.setMatrixAt(i, identity);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;

    return { mesh, mousePosU };
  }, []);

  useEffect(() => {
    grassMesh.mesh.count = bladeCount;
  }, [bladeCount, grassMesh]);

  // Ground plane for raycasting (y = 0)
  const groundPlane = useMemo(
    () => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    []
  );
  const hitTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ raycaster, pointer, camera }, delta) => {
    timeU.value += delta;

    // Raycast pointer against y=0 plane → update mouse uniform
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.ray.intersectPlane(groundPlane, hitTarget);
    if (hit) {
      mousePosU.value.set(hitTarget.x, hitTarget.z);
    }
  });

  return <primitive object={grassMesh.mesh} />;
}
