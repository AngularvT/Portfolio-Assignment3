# Assignment 3 Viber prompts

These prompts were sent in order in the Viber session **Assignment 3 Prisma models and Docker setup**.

## Database setup

> I'm extending my Midterm portfolio for Assignment 3. Please check the project and reuse any Docker setup you find. Run the Next.js app and PostgreSQL with Docker Compose, and use a named volume for the database. Add three related Prisma models: Category, Resource, and SavedResource. A category can have many resources. Each saved item links to a resource and can have a note. Add a migration, sample data for all three models, and an example env file. For now, focus on the database setup. Tell me what you changed and what you were able to test.

## Continue in the Assignment 3 folder

> I checked the old copies and there is no Docker setup to reuse. Please work inside Portfolio-Assignment3 and create the Docker and Prisma setup there. Use the existing app as the base. You can leave the full Docker test for the last step if the service is still starting.

## Recover after the stalled install

> The npm install got stuck. Please write the Docker setup, Prisma schema, migration, and seed first. Use matching Prisma versions and keep my current Next.js version. After the files are ready, try installing the needed packages in one command using the npm cache if possible. We can run the full test after that.

## Connect the resources page

> Please connect the existing resource library and My Learning List to PostgreSQL through Prisma and the API. Reuse the current forms and routes for adding, editing, and deleting resources. On /resources, let visitors save a resource, edit its note, and remove it through the API. Use a server cookie to keep each browser's list separate and prevent duplicate saves. Show the title, category, and note after refresh. Reject invalid requests without saving them. Update the migration and seed as needed. Bind the Docker ports to localhost and generate Prisma Client before the Next.js build. We can run the full test next.

## Fix edge cases and test the containers

> Please make a few final fixes and test the whole app. Keep errors visible when the list reloads. Give each browser a list cookie before it can save, and use the database rule to handle duplicate saves without a server error. Save a new category and its resource together so a failed request leaves no extra record. Then run both services with Docker Compose. Check a save, a note edit, a duplicate, an invalid request, and a second browser. Bring the containers down and back up with the volume kept, and check that the note is still there. Update the README with the setup, migration, and seed commands, sample env values, and local URLs. Tell me which tests passed.

## Check the setup instructions

> Please make the Docker steps easy to follow from a fresh checkout. Put the env copy, Compose startup, and container seed commands together at the top of the README. Show what to click on /resources to save an item and add a note. Explain the two one-to-many relationships in plain English. Please run the container seed command once to check it.

## Clarify when to run the seed

> One small README fix. Tell users to wait until the app is ready before running the seed, since migrations run at startup. Rename 'Local development without Docker' because that option still runs PostgreSQL in Docker.
