import { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Slider from "@mui/material/Slider";
import LabLayout from "../helpers/LabLayout";

type PatternType = "random" | "grid" | "helix";

// Generate vertex positions — LineSegments draws one segment per
// pair of consecutive vertices (0-1, 2-3, …), so each segment is
// completely independent of the others.
function generatePositions(pattern: PatternType, count: number): Float32Array {
  if (pattern === "random") {
    const size = 12;
    const positions = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      for (let end = 0; end < 2; end++) {
        positions[i * 6 + end * 3] = (Math.random() - 0.5) * size;
        positions[i * 6 + end * 3 + 1] = (Math.random() - 0.5) * size;
        positions[i * 6 + end * 3 + 2] = (Math.random() - 0.5) * size;
      }
    }
    return positions;
  }

  if (pattern === "grid") {
    const size = 12;
    const step = size / count;
    const positions = new Float32Array((count + 1) * 2 * 6);
    let idx = 0;
    for (let i = 0; i <= count; i++) {
      const p = -size / 2 + i * step;
      // Segment running along Z
      positions.set([p, 0, -size / 2, p, 0, size / 2], idx);
      idx += 6;
      // Segment running along X
      positions.set([-size / 2, 0, p, size / 2, 0, p], idx);
      idx += 6;
    }
    return positions;
  }

  // helix — consecutive points along a spiral, each segment stands alone
  const turns = 6;
  const radius = 4;
  const height = 10;
  const pointAt = (t: number): [number, number, number] => {
    const angle = t * turns * Math.PI * 2;
    return [
      Math.cos(angle) * radius,
      (t - 0.5) * height,
      Math.sin(angle) * radius,
    ];
  };
  const positions = new Float32Array((count - 1) * 6);
  for (let i = 0; i < count - 1; i++) {
    const [x1, y1, z1] = pointAt(i / (count - 1));
    const [x2, y2, z2] = pointAt((i + 1) / (count - 1));
    positions.set([x1, y1, z1, x2, y2, z2], i * 6);
  }
  return positions;
}

export default function LineSegment() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const linesRef = useRef<THREE.LineSegments | null>(null);
  const materialRef = useRef<THREE.LineBasicMaterial | null>(null);

  const [pattern, setPattern] = useState<PatternType>("random");
  const [count, setCount] = useState(100);
  const [color, setColor] = useState("#50e3c2");
  const [opacity, setOpacity] = useState(1);

  // Build the scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;
    const aspect = width / height;

    // ── Scene ──────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111111);
    sceneRef.current = scene;

    // ── Camera ─────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
    camera.position.set(10, 8, 10);
    camera.lookAt(0, 0, 0);

    // ── Renderer ───────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // ── OrbitControls ──────────────────────────────────────
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 0);

    // ── Lights ─────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(5, 10, 5);
    scene.add(dirLight);

    // ── Reference helpers ──────────────────────────────────
    const grid = new THREE.GridHelper(12, 12, 0x444444, 0x222222);
    grid.position.y = -5.2;
    scene.add(grid);

    const axes = new THREE.AxesHelper(2);
    scene.add(axes);

    // ── The LineSegments object under study ────────────────
    const material = new THREE.LineBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity,
    });
    materialRef.current = material;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(generatePositions(pattern, count), 3),
    );

    const lines = new THREE.LineSegments(geometry, material);
    scene.add(lines);
    linesRef.current = lines;

    // A dim wireframe cube to give the bounding volume context
    const bounds = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(12, 12, 12)),
      new THREE.LineBasicMaterial({ color: 0x333333 }),
    );
    scene.add(bounds);

    // ── Resize handling ────────────────────────────────────
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // ── Animation loop ─────────────────────────────────────
    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // ── Cleanup ────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          if (obj.material instanceof THREE.Material) obj.material.dispose();
        }
      });
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      linesRef.current = null;
      materialRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Rebuild geometry when pattern or count changes ───────
  useEffect(() => {
    const lines = linesRef.current;
    if (!lines) return;

    const oldGeometry = lines.geometry;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(generatePositions(pattern, count), 3),
    );
    lines.geometry = geometry;
    oldGeometry.dispose();
  }, [pattern, count]);

  // ── Sync material parameters ─────────────────────────────
  useEffect(() => {
    const material = materialRef.current;
    if (!material) return;

    material.color.set(color);
    material.opacity = opacity;
    material.needsUpdate = true;
  }, [color, opacity]);

  const controlsUI = (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
      {/* Pattern */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Pattern:
        </Typography>
        {(["random", "grid", "helix"] as PatternType[]).map((p) => (
          <Button
            key={p}
            variant={pattern === p ? "contained" : "outlined"}
            size="small"
            onClick={() => setPattern(p)}
            sx={{ fontSize: "0.8rem", textTransform: "capitalize" }}
          >
            {p}
          </Button>
        ))}
      </Box>

      {/* Count */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 220 }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Count:
        </Typography>
        <Slider
          value={count}
          onChange={(_, v) => setCount(v as number)}
          min={2}
          max={300}
          step={1}
          size="small"
          valueLabelDisplay="auto"
          sx={{ flex: 1 }}
        />
        <TextField
          size="small"
          type="number"
          value={count}
          onChange={(e) => setCount(Math.max(2, Math.min(300, Number(e.target.value))))}
          slotProps={{ htmlInput: { step: 1, min: 2, max: 300 } }}
          sx={{ width: 70 }}
        />
      </Box>

      {/* Color */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Color:
        </Typography>
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          style={{ cursor: "pointer", border: "none", background: "none", width: 32, height: 24 }}
        />
      </Box>

      {/* Opacity */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 220 }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Opacity:
        </Typography>
        <Slider
          value={opacity}
          onChange={(_, v) => setOpacity(v as number)}
          min={0.1}
          max={1}
          step={0.05}
          size="small"
          valueLabelDisplay="auto"
          sx={{ flex: 1 }}
        />
        <TextField
          size="small"
          type="number"
          value={opacity}
          onChange={(e) => setOpacity(Math.max(0.1, Math.min(1, Number(e.target.value))))}
          slotProps={{ htmlInput: { step: 0.05, min: 0.1, max: 1 } }}
          sx={{ width: 70 }}
        />
      </Box>
    </Box>
  );

  return (
    <LabLayout title="LineSegment" controls={controlsUI}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
    </LabLayout>
  );
}
