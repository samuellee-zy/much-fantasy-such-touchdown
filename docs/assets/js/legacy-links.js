// Root URLs were the weekly edition before the clubhouse opened.
if (
  /^#(?:manager-|wrapped-)\d+$|^#(?:fixture-[\d-]+|recap|standings|lab|highlights|next|notebook|roast-draw)$/.test(
    location.hash,
  )
) {
  location.replace("./post.html" + location.search + location.hash);
}
