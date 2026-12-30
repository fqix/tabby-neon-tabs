/** A tab's rotation animation; none while the effects are off. */
const showAnimation = tab => tab.querySelector('.current-tab-indicator')
    ?.getAnimations({ subtree: true }).find(animation => animation.animationName === 'neon-show')

/** Switch every tab to the next effect now; `effectMs` is how long each effect lasts. */
function nextEffect (effectMs) {
    for (const tab of document.querySelectorAll('tab-header')) {
        const show = showAnimation(tab)
        if (show) {
            show.currentTime = (Math.floor(show.currentTime / effectMs) + 1) * effectMs
        }
    }
}

module.exports = { showAnimation, nextEffect }
