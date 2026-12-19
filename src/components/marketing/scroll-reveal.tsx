"use client"

import { useEffect } from "react"

/**
 * Fades in the page's [data-reveal] elements as they scroll into view. Only
 * elements still below the screen are hidden, so nothing visible ever blinks.
 */
export function ScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue
          target.setAttribute("data-reveal", "shown")
          observer.unobserve(target)
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    )
    for (const element of document.querySelectorAll("[data-reveal]")) {
      if (element.getBoundingClientRect().top < window.innerHeight) continue
      element.setAttribute("data-reveal", "hidden")
      observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])

  return null
}
