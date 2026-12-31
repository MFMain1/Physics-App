/**
 * subject.js: the engine's single door to the subject settings in src/subject/.
 * Components import labels, teaching names, theme values and icons from here.
 */
import config from '../subject/config.js'

export const subject = config
export const { labels, teaching, theme, rules } = config
export { AppIcon, ReferenceIcon, SkillsIcon } from '../subject/icons.js'
