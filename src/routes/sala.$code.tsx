import { createFileRoute } from "@tanstack/react-router";
import { RoomApp } from "@/components/game/room-app";

export const Route = createFileRoute("/sala/$code")({
  component: SalaPage,
});

function SalaPage() {
  const { code } = Route.useParams();
  return <RoomApp code={code} />;
}
