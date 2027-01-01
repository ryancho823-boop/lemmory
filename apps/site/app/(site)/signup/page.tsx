import Link from "next/link";
import { Container, PageIntro } from "@/components/site/blocks";
import { StartPaths } from "@/components/site/StartPaths";

export const metadata = { title: "Get started · Lemmory" };

const link = "font-semibold text-ink underline underline-offset-2";

export default function GetStarted() {
  return (
    <Container as="section" className="max-w-4xl py-14 sm:py-20">
      <PageIntro title="How will you use Lemmory?" />
      <div className="mt-10">
        <StartPaths />
      </div>
      <p className="mt-6 text-ink/75">
        Already have an account?{" "}
        <Link href="/login" className={link}>
          Log in
        </Link>
      </p>
      <p className="mt-2 text-ink/75">
        Under 13? A parent or your school has to agree first.{" "}
        <Link href="/privacy#children" className={link}>
          How that works
        </Link>
      </p>
    </Container>
  );
}
