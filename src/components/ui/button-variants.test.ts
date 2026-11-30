import { describe, expect, it } from "vitest"

import { buttonVariants } from "./button-variants"

describe("buttonVariants", () => {
  it("lets a passed class override the variant's colour", () => {
    const classes = buttonVariants({ variant: "ghost", className: "text-alert" }).split(" ")
    expect(classes).toContain("text-alert")
    expect(classes).not.toContain("text-foreground")
  })
})
