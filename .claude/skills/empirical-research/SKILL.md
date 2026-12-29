---
name: empirical-research
description: Evaluate a new idea against the project's design principles and goals, then test the smallest useful version.
disable-model-invocation: true
---

# Empirical research

Use this skill for a new feature, redesign, content change, or product idea.

1. Read `.claude/skills/design-principles/SKILL.md` and `.claude/skills/project-goals/SKILL.md`. Load the current principle list and goal table when they exist.
2. State the idea, the user outcome it should improve, and the assumption that must be true.
3. Check the idea against every relevant principle. Identify conflicts, risks, and the metric that would move if the idea works.
4. Choose the smallest reversible test that can distinguish the idea from the current behavior. Prefer an existing page, lesson, script, fixture, or browser test. Do not build the full feature first.
5. Define the expected result, failure threshold, sample or test data, and stop condition before running the test.
6. Run the test against the real artifact. Record the command, result, date, and limits of the observation.
7. Decide whether to adopt, revise, or reject the idea. If the evidence is weak, say what measurement is still needed.

Do not use a proxy such as compilation, a self-report, or a single opinion as proof of user benefit. Do not optimize a metric while ignoring the project's end outcomes. Keep experiments small, reversible, and connected to one or more project goals.
