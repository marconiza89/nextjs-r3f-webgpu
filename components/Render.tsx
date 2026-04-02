"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useState, useEffect } from "react";
import { WebGPURenderer } from "three/webgpu";
import { WebGLRenderer } from "three";
import { World } from "./World";
import { PostFX } from "./PostFX";

export default function Render() {
  const [canvasKey, setCanvasKey] = useState(0);
  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      setCanvasKey((k) => k + 1);
    }
  }, []);

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Canvas
        key={canvasKey}
        style={{ width: "100%", height: "100%" }}
        dpr={[1, 2]}
        camera={{ fov: 60, position: [0, 8, 0], near: 0.1, far: 200 }}
        gl={async (props) => {
          const hasWebGPU =
            typeof navigator !== "undefined" && "gpu" in navigator;

          if (!hasWebGPU) {
            const r = new WebGLRenderer(props as any);
            r.setPixelRatio(window.devicePixelRatio);
            r.shadowMap.enabled = true;
            return r;
          }

          const adapter = await navigator.gpu.requestAdapter({
            powerPreference: "high-performance",
          });
          if (adapter) {
            const info =
              (adapter as any).info ??
              (await (adapter as any).requestAdapterInfo?.()) ??
              {};
            console.log(
              `[WebGPU] Adapter: ${info.vendor ?? "?"} - ${info.device || info.description || "unknown"} (architecture: ${info.architecture || "n/a"})`
            );
          }

          const r = new WebGPURenderer({
            ...(props as any),
            antialias: true,
            powerPreference: "high-performance",
          });
          await r.init();
          r.shadowMap.enabled = true;
          return r;
        }}
      >
        <Suspense fallback={null}>
          <World />
          <PostFX
            bloomThreshold={0.1}
            bloomStrength={0.3}
            bloomRadius={0.5}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
