import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

// The quick start shows the compose file in full: it must not drift from it.
it("shows deploy/docker-compose.yml in the README as it is", () => {
  const readme = readFileSync("README.md", "utf8");
  const block = /```yaml\n([\s\S]*?)```/.exec(readme)?.[1];
  expect(block).toBe(readFileSync("deploy/docker-compose.yml", "utf8"));
});

// The hash commands run the released image, so the hash matches what it expects.
it("pins the hash commands to the version of deploy/docker-compose.yml", () => {
  const compose = readFileSync("deploy/docker-compose.yml", "utf8");
  const version = /advent-calendar:(\S+)/.exec(compose)?.[1];
  expect(version).toBeDefined();
  for (const file of ["README.md", "docs/hosting.md"]) {
    const images = [
      ...readFileSync(file, "utf8").matchAll(
        /advent-calendar(\S*) node dist\/cli\/hash-password\.js/g,
      ),
    ].map((match) => match[1]);
    expect(images, file).not.toHaveLength(0);
    expect(images, file).toEqual(images.map(() => `:${String(version)}`));
  }
});
