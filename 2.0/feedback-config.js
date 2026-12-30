// How the feedback form sends. This is the only place to change it.
export default {
  // 'mail': opens the visitor's own mail app with everything filled in. Nothing is sent by the page.
  // 'post': sends the letter as JSON to the address in `post`; mail is offered if that fails.
  send: 'mail',

  // Where the letters go.
  mail: 'fayne.tien@gmail.com',

  // Only for 'post': an https address that takes a JSON POST, allows this site (CORS) and answers 2xx.
  // Before you switch to it: say so in the privacy policy, and name the service in `postName`
  // (the form tells the visitor who receives the letter), by language where it differs.
  post: '',
  postName: { en: '' },

  // Only for 'post': give up after so many seconds.
  seconds: 12
};
