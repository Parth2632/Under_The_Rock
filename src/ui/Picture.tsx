import { PICTURE_ART } from '../cave/pictures'
import type { PictureName } from '../day/types'

/** The small version of a cave painting. Our own fixed drawing, so it is safe to insert as HTML. */
export const Picture = ({ name }: { name: PictureName }) => (
  <svg className="picture" viewBox="-29 -29 58 58" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PICTURE_ART[name] }} />
)
