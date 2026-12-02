// Tiny hash router: #/ , #/resources , #/networks
const read = () => location.hash.replace(/^#\/?/, '').split(/[?/]/)[0] || 'home'

export const route = $state({ name: read() })

addEventListener('hashchange', () => {
  route.name = read()
  scrollTo(0, 0)
})
