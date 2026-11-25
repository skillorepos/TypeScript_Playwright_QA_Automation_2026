# Lecture 5 Homework: test the "Delete" button

The posts page has a new feature: a **Delete** button next to your posts. Your task is to write
**3 UI tests** for it in [delete-post.spec.ts](delete-post.spec.ts).

You do not need to build anything new. You will reuse the same pieces as
[ui-tests/posts.spec.ts](../ui-tests/posts.spec.ts): the `posts`, `postsApi` and `postsPage`
fixtures. The goal is to practise **API + UI together**:

- use the **API** to prepare data (fast and reliable)
- use the **UI** to do what a real user does
- use the **API** again to prove the action really changed the data on the server

## 1. See the feature by hand

```bash
npm run start:api
```

Open <http://localhost:3001/login.html> and sign in as `dev@example.com` / `secret123`.

- Create a post. It gets a red **Delete** button.
- Click **Delete**. The message `Post "<title>" deleted` appears and the post is gone.
- The admin's posts (for example **Welcome to the team blog**) have **no** Delete button.

Open DevTools → **Network**, create another post and delete it. You will see the request the
UI sends:

```text
DELETE /api/posts/<id>   →   204 No Content
```

This is the same endpoint that `postsApi.delete(id)` calls in the API tests. The UI and the
tests talk to the **same API**.

Data lives in memory: restart the server (`Ctrl+C`, then `npm run start:api`) to reset it.

## 2. What is already prepared for you

| What | Where | Use it like this |
| ---- | ----- | ---------------- |
| Seed a post through the API (auto cleanup) | `posts` fixture | `const post = await posts.create({ published: true });` |
| Call the API as the QA user | `postsApi` fixture | `await postsApi.get(post.id)`, `await postsApi.delete(post.id)` |
| Open the page | `postsPage.goto()` | `await postsPage.goto();` |
| Find one post in the list | `postsPage.post(title)` | `await expect(postsPage.post(post.title)).toBeVisible();` |
| The Delete button of one post | `postsPage.deleteButton(title)` | `await expect(postsPage.deleteButton(post.title)).toBeVisible();` |
| Click Delete | `postsPage.deletePost(title)` | `await postsPage.deletePost(post.title);` |
| Status message | `postsPage.status` | `await expect(postsPage.status).toHaveText('...');` |

Do not worry about cleanup. The `posts` fixture deletes every post it created after the test.
If your test already deleted it, the fixture gets `404` and that is fine.

## 3. The 3 tests to implement

Each test is already in [delete-post.spec.ts](delete-post.spec.ts) as `test.fixme(...)` with
TODO steps. Change `test.fixme` to `test` when you start working on it.

### Test 1: a post deleted in the UI is removed from the API

**Flow:** API creates → UI deletes → API confirms.

1. Seed a post with `posts.create()`.
2. Open the page and click **Delete** on that post.
3. Check the UI: the status is `Post "<title>" deleted` and the post is not in the list.
4. Check the API: `postsApi.get(post.id)` returns **404**.

**What you learn:** a message on the screen is not proof. The API check shows that the server
really deleted the data.

### Test 2: a post deleted through the API disappears from the UI after reload

**Flow:** API creates → UI shows → API deletes → UI no longer shows it.

1. Seed a post and open the page.
2. Check that the post **is visible** first.
3. Delete it with `postsApi.delete(post.id)` and expect **204**.
4. Open the page again (`postsPage.goto()`) and check that the post is gone.

**What you learn:** step 2 matters. Without it, "the post is not visible" could pass even when
the post was never shown, for example if the page did not load. Always prove the "before" state.

### Test 3: the Delete button is shown only on your own posts

**Flow:** API creates → UI checks what is allowed.

1. Seed a post (the QA user is the author).
2. Open the page.
3. Your post **has** a Delete button: `toBeVisible()`.
4. The admin's seed post `Welcome to the team blog` has **no** Delete button: `toHaveCount(0)`.

**What you learn:** the UI follows the same permission rule as the API (`403` for someone else's
post). It is fine to **read** seed data in a test, but never change or delete it.

## 4. Run your tests

From the repository root:

```bash
npx playwright test -c lectures/05-api-testing --project=homework            # headless
npx playwright test -c lectures/05-api-testing --project=homework --headed   # watch it
npx playwright test -c lectures/05-api-testing --project=homework --debug    # step by step
```

The server starts automatically. The `homework` project first runs `ui-tests/auth.setup.ts`, so
the browser is already signed in.

Before you start, the result is `1 passed` (the setup) and `3 skipped`. When you are done, it
should be `4 passed`.

## 5. Done when

- [ ] All 3 tests use `test(...)` (no `test.fixme` left) and pass.
- [ ] Each test passes when it runs alone and when the 3 tests run together.
- [ ] There are no URLs, tokens or `waitForTimeout` calls in the spec.
- [ ] Every test seeds its **own** post. Only test 3 reads seed data, and no test changes it.
- [ ] Every test has the Arrange / Act / Assert parts from the comments.

## 6. Hints (read only if you get stuck)

<details>
<summary>How do I get the id and the title of the seeded post?</summary>

`posts.create()` returns the created `Post`:

```ts
const post = await posts.create();
post.id;    // for postsApi.get(post.id) / postsApi.delete(post.id)
post.title; // for postsPage.post(post.title) / postsPage.deletePost(post.title)
```

</details>

<details>
<summary>How do I check the status code?</summary>

The API client returns the response, not JSON:

```ts
const response = await postsApi.get(post.id);
expect(response.status()).toBe(404);
```

</details>

<details>
<summary>How do I check that something is NOT on the page?</summary>

```ts
await expect(postsPage.post(post.title)).toHaveCount(0);
await expect(postsPage.deleteButton('Welcome to the team blog')).toHaveCount(0);
```

Web-first assertions wait and retry until the condition is true, so you do not need extra waits.

</details>

<details>
<summary>Bonus (optional)</summary>

Delete a post through the API while the page is open, **without** reloading, then click its
Delete button in the UI. What does the status message say, and which status code did the API
return? Write a test for it.

</details>
