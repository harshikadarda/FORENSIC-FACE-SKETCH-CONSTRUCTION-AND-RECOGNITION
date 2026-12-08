import { FeatureLibrary } from '../FeatureLibrary'

export default function FeatureLibraryExample() {
  return (
    <div className="h-[600px] w-[280px]">
      <FeatureLibrary onFeatureDrag={(feature) => console.log('Feature dragged:', feature)} />
    </div>
  )
}
