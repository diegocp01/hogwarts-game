// Decide before requesting any textures. A mode change reloads the scene so
// the two texture sets never occupy graphics memory at the same time.
const params=new URLSearchParams(location.search)
export const phone=matchMedia('(pointer:coarse), (max-width:700px)').matches
export const lite=params.has('quality')?params.get('quality')==='lite':phone
export const mapsPath=lite?'assets/lite/':'assets/flight/'
export const useBake=params.get('bake')!=='off'
