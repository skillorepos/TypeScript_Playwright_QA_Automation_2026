// HOMEWORK: Test the new "Delete" button on the posts page (instructions: homework/README.md).
//
// Every test below is marked `test.fixme`, so Playwright SKIPS it for now.
// When you start a test, change `test.fixme(` to `test(` and replace the TODO comments with code.
//
// Fixtures you can ask for (the same ones ui-tests/posts.spec.ts uses):
//   postsPage -> PostsPage page object, the browser is already signed in as the QA user
//   posts     -> posts.create({ ... }) seeds a post through the API and deletes it after the test
//   postsApi  -> PostsApiClient, signed in as the QA user, for checking or changing data
import { test, expect } from '../fixtures/ui.fixture';

test.describe('Delete a post', () => {
	// UI does the action -> the API proves it really happened.
	test.fixme('1. a post deleted in the UI is removed from the API', async ({ posts, postsPage, postsApi }) => {
		// Arrange
		// TODO: seed one post through the API with posts.create()

		// Act
		// TODO: open the posts page
		// TODO: click the Delete button of YOUR post (PostsPage has a helper for it)

		// Assert: the UI
		// TODO: the status message is: Post "<title>" deleted
		// TODO: the post is no longer in the list

		// Assert: the API
		// TODO: GET the post by id with postsApi and expect status 404
	});

	// The API does the action -> the UI must show the new state.
	test.fixme('2. a post deleted through the API disappears from the UI after reload', async ({ posts, postsPage, postsApi }) => {
		// Arrange
		// TODO: seed one post through the API
		// TODO: open the posts page and check that the post IS visible (why is this step important?)

		// Act
		// TODO: delete the post with postsApi and expect status 204

		// Assert
		// TODO: reload the page (open it again)
		// TODO: the post is no longer in the list
	});

	// The UI follows the same rule as the API: only the author (or an admin) may delete a post.
	test.fixme('3. the Delete button is shown only on your own posts', async ({ posts, postsPage }) => {
		// Arrange
		// TODO: seed one post through the API (the QA user is its author)

		// Act
		// TODO: open the posts page

		// Assert
		// TODO: your post HAS a Delete button
		// TODO: the seed post "Welcome to the team blog" (written by the admin) has NO Delete button
	});
});
