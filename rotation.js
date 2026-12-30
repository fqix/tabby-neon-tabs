const RANDOM_TURNS = 100

/** Names of the effects in the order they take turns, after which it repeats. */
let turns = []
let isRandom = false
let planned = ''

/** Plan the turns of the effects `names`, and return them; at random, an effect never follows itself. The same request keeps the plan, so that the effect on show stays. */
function planTurns (names, random) {
    const request = JSON.stringify([names, random])
    if (request === planned) { return turns }
    planned = request
    isRandom = random && names.length > 1
    turns = isRandom ? [] : names
    while (isRandom && turns.length < RANDOM_TURNS) {
        // The last turn is followed by the first one
        const taken = [turns.at(-1), turns.length === RANDOM_TURNS - 1 && names.length > 2 ? turns[0] : null]
        const choices = names.filter(name => !taken.includes(name))
        turns.push(choices[Math.floor(Math.random() * choices.length)])
    }
    return turns
}

/** A tab's rotation animations, one for each film strip, which run in step; none while the effects are off. */
const showAnimations = tab => (tab.querySelector('.current-tab-indicator')?.getAnimations({ subtree: true }) ?? [])
    .filter(animation => ['neon-show', 'neon-show-long'].includes(animation.animationName))

/** Name of the effect that a tab is showing, if any. */
function currentEffect (tab) {
    const [show] = showAnimations(tab)
    return show && turns[Math.floor(show.effect.getComputedTiming().progress * turns.length)]
}

/** Put the active tab's effect in its `data-effect`, for styles that depend on it. */
function mark () {
    const tab = document.querySelector('tab-header.active')
    if (tab) { tab.dataset.effect = currentEffect(tab) ?? '' }
}

/** Keep the mark up to date; the film starts when a tab becomes active. */
function startMarking () {
    setInterval(mark, 1000)
    document.addEventListener('animationstart', event => { if (event.animationName === 'neon-film') { mark() } })
}

/** At random, start each new tab at a turn of its own; otherwise they would all begin with the same effect. */
function startShuffling () {
    document.addEventListener('animationstart', event => {
        const tab = event.animationName === 'neon-show' && isRandom && event.target.closest('tab-header')
        if (!tab) { return }
        const turn = Math.floor(Math.random() * turns.length)
        for (const show of showAnimations(tab)) { show.currentTime = turn * show.effect.getTiming().duration / turns.length }
        mark()
    })
}

/** Switch every tab to the next effect now; `effectMs` is how long each effect lasts. */
function nextEffect (effectMs) {
    for (const tab of document.querySelectorAll('tab-header')) {
        const shows = showAnimations(tab)
        const turn = Math.floor(shows[0]?.currentTime / effectMs) + 1
        for (const show of shows) { show.currentTime = turn * effectMs }
    }
    mark()
}

module.exports = { planTurns, currentEffect, startMarking, startShuffling, nextEffect }
