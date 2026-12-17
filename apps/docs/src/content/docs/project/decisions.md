---
title: Decisions
description: Why StreamMyReels is built the way it is.
---

## TypeScript everywhere

The client and the server share their data formats, so a change that breaks one of them fails the
type check. Earlier versions had services in Rust. The server mostly waits for downloads and disks,
so the speed of Rust brought little.

## yt-dlp as a separate program

yt-dlp changes often, because video sites do. Running it as its own program means it can be updated
without changing our code.

## A queue in the database

The list of downloads is also the queue. There is no extra service to run, and nothing is lost in a
restart.

## SQLite

It needs no setup and is a single file to back up. The queries are also tested with Postgres, so
the code does not depend on one database.

## Files named by id

Titles can contain anything and can be the same for two videos. Ids made by the server are always
safe as file names.

## Node runs the TypeScript files

The server has no build step. Node.js 26 removes the types while loading the files.
