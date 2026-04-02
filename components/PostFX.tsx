"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three/webgpu";
import { pass } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";

type Props = {
  bloomThreshold?: number; // 0..1
  bloomStrength?: number;  // 0..3
  bloomRadius?: number;    // 0..1
};

export function PostFX({
  bloomThreshold = 0.0,
  bloomStrength = 1.0,
  bloomRadius = 0.0,
}: Props) {
  const gl = useThree((s) => s.gl) as unknown as THREE.WebGPURenderer;
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);

  const postRef = useRef<any>(null);
  const bloomRef = useRef<any>(null);

  useEffect(() => {
    const scenePass = pass(scene, camera);
    const beauty = scenePass.getTextureNode("output");

    const b = bloom(beauty);
    b.threshold.value = bloomThreshold;
    b.strength.value = bloomStrength;
    b.radius.value = bloomRadius;

    const pp = new (THREE as any).PostProcessing(gl);
    pp.outputNode = beauty.add(b);

    postRef.current = pp;
    bloomRef.current = b;

    return () => {
      if (pp.dispose) pp.dispose();
      postRef.current = null;
      bloomRef.current = null;
    };
  }, [gl, scene, camera]);

  useEffect(() => {
    if (!bloomRef.current) return;
    bloomRef.current.threshold.value = bloomThreshold;
    bloomRef.current.strength.value = bloomStrength;
    bloomRef.current.radius.value = bloomRadius;
  }, [bloomThreshold, bloomStrength, bloomRadius]);

  useFrame(() => {
    if (!postRef.current) return;
    postRef.current.render();
  }, 1);

  return null;
}
