import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_AVATAR, SQUIRCLE_AVATARS, avatarFor } from "./avatars";

test("each template id keeps one of the twelve squircle avatars", () => {
  assert.equal(SQUIRCLE_AVATARS.length, 12);
  assert.equal(new Set(SQUIRCLE_AVATARS).size, 12);
  assert.equal(avatarFor("coding-workflow"), avatarFor("coding-workflow"));
  assert.ok(SQUIRCLE_AVATARS.includes(avatarFor("coding-workflow") as (typeof SQUIRCLE_AVATARS)[number]));
  assert.notEqual(DEFAULT_AVATAR, avatarFor("coding-workflow"));
});
