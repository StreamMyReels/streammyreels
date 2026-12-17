# Instructions for Claude

This repository uses GitHub Copilot's format for all agent instructions. There is no alternative:
never add instructions, skills, commands or agents to `.claude`, even when a tool suggests it.

- Whole repository: `.github/copilot-instructions.md`, loaded below.
- Rules for some files: `.github/instructions/*.instructions.md`. Read the one whose `applyTo`
  matches before you edit a file.
- Skills: `.github/skills/<name>/SKILL.md`. Claude does not find these by itself, so read the file
  when a task matches the list below.

@../.github/copilot-instructions.md
