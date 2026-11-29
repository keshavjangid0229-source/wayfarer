# Regression checks

## PDF artwork keeps its white background

Export the packing list and inspect the space around a transparent illustration. It should blend into the white page. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/9279d43439e38696de8492f042aca99b52fe185f)

## PDF day headings and activity spacing

Export a multi-day itinerary. Compare successive day pages for consistent heading size and spacing between activities. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/ba9af0c28522eb32bd24eca8a69ebb732d1196ed)

## PDF day layouts follow the brochure design

Export trips of different lengths. Check that each generated day receives its own numbered day layout. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/6154e3ac975808325310eb8cbc2bb0be9466c976)

## Escape dismisses pending destination suggestions

Type three letters, immediately press Escape and wait for the search response. The list should stay closed and the input should retain the typed text. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/284fed14c42d2cfec20e2208ccfe64d060745677)

## Trip style reaches itinerary generation

Select Photography and submit the form. Inspect the plan request and confirm that its style is Photography. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/e7b04750a35d98eb9b75633311840568d406b063)

## Favorite destinations stay in sync

Open the landing page in two tabs. Favorite a destination in one tab and check the heart in the other. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/73a4c198160d928eba610bdfd25fa4945d7eb720)

## Landing controls stay aligned on laptop screens

At laptop width, inspect the destination, date and budget fields alongside the submit button for consistent alignment. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/03bb0760b575a2620eb5dba8cbe7fe9b08ae8bf5)

## Failed landmark thumbnails recover

Open an itinerary with a landmark photo and make its primary image unavailable. Check that the photo component attempts its fallback. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/27b138a790f5d8f2353cd8c4ffba6617aa143ab9)

## The valley hero uses the sharper source image

Open the landing page at desktop width and inspect the valley hero asset at its natural resolution. [Original change](https://github.com/keshavjangid0229-source/wayfarer/commit/db5578bf0428720be65058c024ec8413fd352ad3)
