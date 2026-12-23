// Vercel can hold the Google OAuth keys under either name: the Auth.js standard one or Client_ID / Client_secret.
export const googleClientId = process.env.AUTH_GOOGLE_ID ?? process.env.Client_ID
export const googleClientSecret = process.env.AUTH_GOOGLE_SECRET ?? process.env.Client_secret
