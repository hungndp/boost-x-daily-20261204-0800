// Boost make.fun's newest posts on X — entry program (Node 22, standard
// library only).
//
// The entry is the posts themselves: up to 4 of your own posts on X, all
// from one public account, each quoting (Repost -> Quote) or directly
// replying to a different one of make.fun's newest posts on x.com/makefunai,
// with make.fun or @makefunai and your play code in each post's own words.
// This program does the one mechanical job the bounty asks of it: it hands
// the list of those posts, POSTS.json, to the grader by copying it into the
// output directory. Nothing it writes is scored — the house reads POSTS.json
// from the repository and the posts' reposts, quotes and likes from X.
//
// POSTS.json starts as an empty placeholder ({"posts": []}) while the posts
// are still being drafted; it is filled with the real post addresses before
// the entry is submitted. An empty list is not a submittable entry.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const POSTS_FILE = 'POSTS.json';
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function loadPostsList(): Buffer {
  const source = join(BOT_DIR, POSTS_FILE);
  try {
    return readFileSync(source);
  } catch (err) {
    console.error(`Could not read ${POSTS_FILE} from ${BOT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }
}

function countListedPosts(bytes: Buffer): number {
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString('utf8'));
  } catch {
    console.error(`${POSTS_FILE} is not valid JSON.`);
    process.exit(1);
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !Array.isArray((parsed as { posts?: unknown }).posts)
  ) {
    console.error(`${POSTS_FILE} must be an object with a "posts" list.`);
    process.exit(1);
  }
  const posts = (parsed as { posts: unknown[] }).posts;
  const addressPattern = /^https:\/\/(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;
  for (const post of posts) {
    if (typeof post !== 'string' || !post.startsWith('https://')) {
      console.error(`${POSTS_FILE} holds a post address that is not an https URL: ${String(post)}`);
      process.exit(1);
    }
    if (!addressPattern.test(post)) {
      console.error(`${POSTS_FILE} holds a post address that is not an X status URL: ${post}`);
      process.exit(1);
    }
  }
  return posts.length;
}

function handInPosts(bytes: Buffer): void {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const destination = join(OUTPUT_DIR, POSTS_FILE);
  const staged = join(OUTPUT_DIR, `.${POSTS_FILE}.staged`);
  try {
    writeFileSync(staged, bytes);
    copyFileSync(staged, destination);
  } catch (err) {
    console.error(`Could not write ${POSTS_FILE} to ${OUTPUT_DIR}: ${(err as Error).message}`);
    process.exit(1);
  }
  const written = readFileSync(destination);
  if (!written.equals(bytes)) {
    console.error(`${POSTS_FILE} in ${OUTPUT_DIR} does not match the repository copy.`);
    process.exit(1);
  }
  console.log(`${POSTS_FILE} handed in with ${countListedPosts(bytes)} post(s) listed.`);
}

const postsBytes = loadPostsList();
const listed = countListedPosts(postsBytes);
if (listed === 0) {
  console.warn(`${POSTS_FILE} lists no posts yet — the entry is still being drafted, not submittable.`);
}
if (listed > 4) {
  console.error(`${POSTS_FILE} lists ${listed} posts, but the bounty takes at most 4 — trim the list before submitting.`);
  process.exit(1);
}
handInPosts(postsBytes);
