import { useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";

function GitHubIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
    </svg>
  );
}

interface TopicCard {
  title: string;
  description: string;
  path: string;
  emoji: string;
}

const topics: TopicCard[] = [
  {
    title: "Scene Background",
    description:
      "Explore different scene background options — solid colors, gradients, and textures.",
    path: "/scene-background",
    emoji: "🎨",
  },
  {
    title: "Fog",
    description:
      "Experiment with linear fog and exponential fog to add depth and atmosphere.",
    path: "/fog",
    emoji: "🌫️",
  },
  {
    title: "PerspectiveCamera",
    description:
      "Visualize the camera frustum and interactively adjust FOV, near/far planes, and zoom.",
    path: "/perspective-camera",
    emoji: "📷",
  },
  {
    title: "LineSegment",
    description:
      "Render independent line segments with THREE.LineSegments — random scatter, grids, and spirals.",
    path: "/line-segment",
    emoji: "📏",
  },
  {
    title: "Line",
    description: "Line",
    path: "/line",
    emoji: "🦴"
  },
  {
    title: "Mesh",
    description:
      "Combine geometries and materials in THREE.Mesh — inspect segments, wireframes, flat shading, and PBR properties.",
    path: "/mesh",
    emoji: "🧊",
  },
];

export default function Home() {
  const navigate = useNavigate();

  return (
    <Box
      sx={{
        minHeight: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        px: 4,
        py: 8,
        position: "relative",
      }}
    >
      <Tooltip title="View on GitHub">
        <IconButton
          component="a"
          href="https://github.com/wukaipeng-dev/threejs-lab"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub repository"
          sx={{
            position: "absolute",
            top: 16,
            right: 16,
            color: "text.secondary",
            border: "1px solid",
            borderColor: "divider",
            "&:hover": {
              color: "text.primary",
              borderColor: "primary.main",
            },
          }}
        >
          <GitHubIcon />
        </IconButton>
      </Tooltip>
      <Box sx={{ textAlign: "center", mb: 6 }}>
        <Typography
          variant="h1"
          sx={{
            background: "linear-gradient(180deg, #ffffff 0%, rgba(255, 255, 255, 0.65) 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Three.js Lab
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          Interactive experiments to learn Three.js
        </Typography>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
          gap: 3,
          width: "100%",
          maxWidth: 900,
        }}
      >
        {topics.map((topic) => (
          <Card
            key={topic.path}
            sx={{
              "&:hover": {
                borderColor: "primary.main",
                transform: "translateY(-2px)",
              },
            }}
          >
            <CardActionArea
              onClick={() => navigate(topic.path)}
              sx={{ p: 2 }}
            >
              <CardContent>
                <Typography sx={{ fontSize: "2rem", mb: 1 }}>
                  {topic.emoji}
                </Typography>
                <Typography variant="h4" sx={{ mb: 1 }}>
                  {topic.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {topic.description}
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Box>
  );
}
