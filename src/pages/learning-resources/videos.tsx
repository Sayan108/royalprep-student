import { Icon } from '../../shared/ui/icon'
import { masterclassSlots } from '../../shared/config/masterclass'
import { LearningResourceList } from '../../features/learning-resource-list'
import { ScreenLayout } from '../../widgets/screen-layout'

export function Masterclass() {
  return <ScreenLayout>
    <div className="workspace-heading"><h1>Masterclass videos</h1><p>Browse the planned MRCS Part A lessons.</p></div>
    <div className="workspace-banner"><strong>Video lessons are coming soon.</strong></div>
    <section className="workspace-section"><LearningResourceList kinds="masterclass"/></section>
    <ol className="workspace-grid workspace-list">{masterclassSlots.map(slot => <li className="screen-card" id={'lesson-' + slot.number} key={slot.number}>
      <div className="workspace-row"><Icon icon={slot.icon} size={20}/><small>Lesson {slot.number}</small></div>
      <h3>{slot.title}</h3>
    </li>)}</ol>
  </ScreenLayout>
}
