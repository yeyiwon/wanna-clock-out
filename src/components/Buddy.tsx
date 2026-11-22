import { MoonDragon } from "./MoonDragon";
import type { PetMood } from "./pet-bus";

export function Buddy({ size = 40, mood, className }: { size?: number; mood?: PetMood; className?: string }) {
  return (
    <span className={`buddy ${className ?? ""}`} style={{ width: size, height: size }}>
      <MoonDragon size={size} mood={mood} />
    </span>
  );
}
