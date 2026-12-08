import { Box } from "@mui/material"
import LabLayout from "../helpers/LabLayout"
import { useEffect, useRef } from "react"
import * as THREE from "three";

export default function Line() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const aspect = width / height;

    // ── Renderer ───────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    console.log('Add Renderer')

    // ── Cleanup ────────────────────────────────────────────
    return () => {
      renderer.dispose();
      console.log('Dispose Renderer')
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    }
  }, [])

  return (<LabLayout title="Line">
    <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
  </LabLayout>)
}