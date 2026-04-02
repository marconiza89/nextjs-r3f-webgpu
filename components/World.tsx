// World.tsx
"use client";

import { Suspense, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { Grass } from "./Grass";

const LIGHTS = [
  { color: "#61F893", speed: 0.4,  phaseX: 0,            rx: 4.0, rz: 3.5 },
  { color: "#E16F48", speed: 0.27, phaseX: Math.PI * 0.7, rx: 3.5, rz: 4.0 },
  { color: "#D2D071", speed: 0.35, phaseX: Math.PI * 1.4, rx: 4.5, rz: 3.0 },
] as const;

function AnimatedLights() {
  const refs = [
    useRef<THREE.Group>(null),
    useRef<THREE.Group>(null),
    useRef<THREE.Group>(null),
  ];

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    LIGHTS.forEach((def, i) => {
      const g = refs[i].current;
      if (!g) return;
      g.position.x = Math.sin(t * def.speed + def.phaseX) * def.rx;
      g.position.y = 0.4;
      g.position.z = Math.cos(t * def.speed * 0.6 + def.phaseX) * def.rz;
    });
  });

  return (
    <>
      {LIGHTS.map((def, i) => (
        <group key={def.color} ref={refs[i]}>
          <pointLight color={def.color} intensity={8} distance={8} />
          <mesh>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshStandardMaterial
              color={def.color}
              emissive={def.color}
              emissiveIntensity={6}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
    </>
  );
}

export function World() {
  return (
    <Suspense fallback={null}>
      <OrbitControls target={[0, 0, 0]} />
      <Environment
        files="/env/moonless_golf_2k.hdr"
        environmentIntensity={0.2}
        background
        backgroundIntensity={0.009}
      />
      <AnimatedLights />
      <Grass bladeCount={100000} />
    </Suspense>
  );
}
