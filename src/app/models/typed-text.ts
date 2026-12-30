// A line from the API that says which words and numbers in it belong to a damage type. The texts of the parts joined are
// the whole text. Without parts, as in battle rounds from before the API had them, the text is plain.
export interface TypedText {
  text: string
  parts?: TextPart[]
}

export interface TextPart {
  text: string
  damageType?: string | null // Its color is in theme/damage-types.scss
  muted?: boolean // Less important than the rest, such as "(3 overkill)"
}
