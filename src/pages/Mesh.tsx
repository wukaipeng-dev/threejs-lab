import { useState, useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Slider from "@mui/material/Slider";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import LabLayout from "../helpers/LabLayout";

type GeometryType = "box" | "sphere" | "torus" | "cone" | "torusKnot";
type MaterialType = "standard" | "phong" | "normal" | "basic";

interface MeshStats {
  vertices: number;
  triangles: number;
  geometryName: string;
  materialName: string;
}

const GEOMETRY_OPTIONS: { value: GeometryType; label: string }[] = [
  { value: "box", label: "Box" },
  { value: "sphere", label: "Sphere" },
  { value: "torus", label: "Torus" },
  { value: "cone", label: "Cone" },
  { value: "torusKnot", label: "TorusKnot" },
];

const MATERIAL_OPTIONS: { value: MaterialType; label: string }[] = [
  { value: "standard", label: "Standard" },
  { value: "phong", label: "Phong" },
  { value: "normal", label: "Normal" },
  { value: "basic", label: "Basic" },
];

function createGeometry(type: GeometryType, segments: number): THREE.BufferGeometry {
  switch (type) {
    case "box":
      return new THREE.BoxGeometry(1.8, 1.8, 1.8, segments, segments, segments);
    case "sphere":
      return new THREE.SphereGeometry(
        1.25,
        Math.max(4, segments * 4),
        Math.max(3, segments * 2),
      );
    case "torus":
      return new THREE.TorusGeometry(
        1.0,
        0.38,
        Math.max(3, segments * 2),
        Math.max(6, segments * 4),
      );
    case "cone":
      return new THREE.ConeGeometry(1.1, 2.1, Math.max(3, segments * 4), segments);
    case "torusKnot":
      return new THREE.TorusKnotGeometry(
        0.85,
        0.28,
        segments * 12,
        Math.max(3, segments * 2),
      );
  }
}

function createMaterial(
  type: MaterialType,
  options: {
    color: string;
    roughness: number;
    metalness: number;
    wireframe: boolean;
    flatShading: boolean;
  },
): THREE.Material {
  const { color, roughness, metalness, wireframe, flatShading } = options;

  switch (type) {
    case "standard":
      return new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        roughness,
        metalness,
        wireframe,
        flatShading,
      });
    case "phong":
      return new THREE.MeshPhongMaterial({
        color: new THREE.Color(color),
        shininess: 80,
        wireframe,
        flatShading,
      });
    case "normal":
      return new THREE.MeshNormalMaterial({
        wireframe,
        flatShading,
      });
    case "basic":
      return new THREE.MeshBasicMaterial({
        color: new THREE.Color(color),
        wireframe,
      });
  }
}

function computeStats(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
): MeshStats {
  const posAttr = geometry.getAttribute("position");
  const vertices = posAttr ? posAttr.count : 0;
  const triangles = geometry.index
    ? Math.floor(geometry.index.count / 3)
    : Math.floor(vertices / 3);

  return {
    vertices,
    triangles,
    geometryName: geometry.type,
    materialName: material.type,
  };
}

export default function Mesh() {
  const containerRef = useRef<HTMLDivElement>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const autoRotateRef = useRef(true);

  const [geometryType, setGeometryType] = useState<GeometryType>("torusKnot");
  const [segments, setSegments] = useState(6);
  const [materialType, setMaterialType] = useState<MaterialType>("standard");
  const [color, setColor] = useState("#0070f3");
  const [roughness, setRoughness] = useState(0.35);
  const [metalness, setMetalness] = useState(0.2);
  const [wireframe, setWireframe] = useState(false);
  const [flatShading, setFlatShading] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [stats, setStats] = useState<MeshStats>({
    vertices: 0,
    triangles: 0,
    geometryName: "TorusKnotGeometry",
    materialName: "MeshStandardMaterial",
  });

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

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

    // ── Camera ─────────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 1000);
    camera.position.set(3.2, 2.2, 4.2);
    camera.lookAt(0, 0, 0);

    // ── Renderer ───────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Subtle studio environment for PBR MeshStandardMaterial reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.6;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // ── OrbitControls ──────────────────────────────────────
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 0);

    // ── Lights ─────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0xffffff, 0.35));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x50e3c2, 0.5);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // ── Reference helpers ──────────────────────────────────
    const grid = new THREE.GridHelper(10, 10, 0x333333, 0x222222);
    grid.position.y = -1.8;
    scene.add(grid);

    // ── The Mesh object under study ────────────────────────
    const initialGeometry = createGeometry(geometryType, segments);
    const initialMaterial = createMaterial(materialType, {
      color,
      roughness,
      metalness,
      wireframe,
      flatShading,
    });

    const mesh = new THREE.Mesh(initialGeometry, initialMaterial);
    scene.add(mesh);
    meshRef.current = mesh;
    setStats(computeStats(initialGeometry, initialMaterial));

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
    const clock = new THREE.Clock();
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      if (autoRotateRef.current && meshRef.current) {
        meshRef.current.rotation.y += delta * 0.45;
        meshRef.current.rotation.x += delta * 0.15;
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // ── Cleanup ────────────────────────────────────────────
    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      envRT.dispose();
      renderer.dispose();
      if (meshRef.current) {
        meshRef.current.geometry.dispose();
        if (meshRef.current.material instanceof THREE.Material) {
          meshRef.current.material.dispose();
        }
      }
      grid.geometry.dispose();
      if (grid.material instanceof THREE.Material) {
        grid.material.dispose();
      }
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      meshRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Rebuild geometry when geometryType or segments change ─
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const oldGeometry = mesh.geometry;
    const newGeometry = createGeometry(geometryType, segments);
    mesh.geometry = newGeometry;
    oldGeometry.dispose();

    if (mesh.material instanceof THREE.Material) {
      setStats(computeStats(newGeometry, mesh.material));
    }
  }, [geometryType, segments]);

  // ── Swap material when materialType changes ──────────────
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const oldMaterial = mesh.material;
    const newMaterial = createMaterial(materialType, {
      color,
      roughness,
      metalness,
      wireframe,
      flatShading,
    });
    mesh.material = newMaterial;
    if (oldMaterial instanceof THREE.Material) {
      oldMaterial.dispose();
    }
    setStats(computeStats(mesh.geometry, newMaterial));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [materialType]);

  // ── Sync material properties in place ────────────────────
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !(mesh.material instanceof THREE.Material)) return;

    const mat = mesh.material;
    let needsShaderUpdate = false;

    if ("color" in mat && mat.color instanceof THREE.Color) {
      mat.color.set(color);
    }
    if (mat instanceof THREE.MeshStandardMaterial) {
      mat.roughness = roughness;
      mat.metalness = metalness;
    }
    if ("wireframe" in mat) {
      mat.wireframe = wireframe;
    }
    if ("flatShading" in mat && mat.flatShading !== flatShading) {
      mat.flatShading = flatShading;
      needsShaderUpdate = true;
    }

    if (needsShaderUpdate) {
      mat.needsUpdate = true;
    }
  }, [color, roughness, metalness, wireframe, flatShading]);

  const controlsUI = (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "center" }}>
      {/* Geometry */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Geometry:
        </Typography>
        {GEOMETRY_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            variant={geometryType === opt.value ? "contained" : "outlined"}
            size="small"
            onClick={() => setGeometryType(opt.value)}
            sx={{ fontSize: "0.8rem" }}
          >
            {opt.label}
          </Button>
        ))}
      </Box>

      {/* Segments */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 210 }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Segments:
        </Typography>
        <Slider
          value={segments}
          onChange={(_, v) => setSegments(v as number)}
          min={1}
          max={12}
          step={1}
          size="small"
          valueLabelDisplay="auto"
          sx={{ flex: 1 }}
        />
        <TextField
          size="small"
          type="number"
          value={segments}
          onChange={(e) =>
            setSegments(Math.max(1, Math.min(12, Number(e.target.value) || 1)))
          }
          slotProps={{ htmlInput: { step: 1, min: 1, max: 12 } }}
          sx={{ width: 65 }}
        />
      </Box>

      {/* Material */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
          Material:
        </Typography>
        {MATERIAL_OPTIONS.map((opt) => (
          <Button
            key={opt.value}
            variant={materialType === opt.value ? "contained" : "outlined"}
            size="small"
            onClick={() => setMaterialType(opt.value)}
            sx={{ fontSize: "0.8rem" }}
          >
            {opt.label}
          </Button>
        ))}
      </Box>

      {/* Color (not used by MeshNormalMaterial) */}
      {materialType !== "normal" && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
            Color:
          </Typography>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{
              cursor: "pointer",
              border: "none",
              background: "none",
              width: 32,
              height: 24,
            }}
          />
        </Box>
      )}

      {/* PBR Roughness & Metalness for MeshStandardMaterial */}
      {materialType === "standard" && (
        <>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 185 }}>
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
              Roughness:
            </Typography>
            <Slider
              value={roughness}
              onChange={(_, v) => setRoughness(v as number)}
              min={0}
              max={1}
              step={0.05}
              size="small"
              valueLabelDisplay="auto"
              sx={{ flex: 1 }}
            />
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 185 }}>
            <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: "nowrap" }}>
              Metalness:
            </Typography>
            <Slider
              value={metalness}
              onChange={(_, v) => setMetalness(v as number)}
              min={0}
              max={1}
              step={0.05}
              size="small"
              valueLabelDisplay="auto"
              sx={{ flex: 1 }}
            />
          </Box>
        </>
      )}

      {/* Toggles */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Button
          variant={wireframe ? "contained" : "outlined"}
          size="small"
          onClick={() => setWireframe((v) => !v)}
          sx={{ fontSize: "0.8rem" }}
        >
          Wireframe
        </Button>
        {materialType !== "basic" && (
          <Button
            variant={flatShading ? "contained" : "outlined"}
            size="small"
            onClick={() => setFlatShading((v) => !v)}
            sx={{ fontSize: "0.8rem" }}
          >
            Flat Shading
          </Button>
        )}
        <Button
          variant={autoRotate ? "contained" : "outlined"}
          size="small"
          onClick={() => setAutoRotate((v) => !v)}
          sx={{ fontSize: "0.8rem" }}
        >
          Auto Rotate
        </Button>
      </Box>
    </Box>
  );

  return (
    <LabLayout title="Mesh" controls={controlsUI}>
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />
      <Box
        sx={{
          position: "absolute",
          top: 12,
          left: 12,
          px: 1.5,
          py: 1,
          borderRadius: 1.5,
          bgcolor: "rgba(17, 17, 17, 0.78)",
          backdropFilter: "blur(8px)",
          border: "1px solid",
          borderColor: "divider",
          pointerEvents: "none",
        }}
      >
        <Typography
          variant="caption"
          sx={{ display: "block", fontFamily: "monospace", color: "text.primary" }}
        >
          new THREE.Mesh({stats.geometryName}, {stats.materialName})
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Vertices: {stats.vertices.toLocaleString()} · Triangles:{" "}
          {stats.triangles.toLocaleString()}
        </Typography>
      </Box>
    </LabLayout>
  );
}
