import FlipText from "./flip-text";

export default function HeroHeader() {
  return (
    <h1 className="max-w-4xl text-4xl font-extrabold tracking-[-0.03em] text-foreground leading-[1.08] sm:text-6xl">
      <FlipText duration={0.85} delay={0.05} loop={false} className="text-foreground/75">
        The Transparent Paid Leaderboard for
      </FlipText>{" "}
      <FlipText duration={0.95} delay={0.25} loop={false} className="text-primary">
        Indian Businesses.
      </FlipText>
    </h1>
  );
}
