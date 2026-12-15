// Public connection settings. The anon key is meant to be public: every table is
// protected by row-level security and participants only reach token-checked functions.
window.CFG = {
  url: 'https://thaaabduhszfuqwbodts.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRoYWFhYmR1aHN6ZnVxd2JvZHRzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4ODQ2MjMsImV4cCI6MjExMjQ2MDYyM30.4MyV87IzGzkepG3e75pJMCqOIYiOK7yu7P-UumxsrAc',
  lmsUrl: 'https://lms.emofa.ge', // sign-in with the ERP account goes through the LMS, whose server holds the ERP key
  frameEverySec: 20,   // webcam frame sent to the proctor
  pollEverySec: 8      // participant checks for pause / warning / chat
};
