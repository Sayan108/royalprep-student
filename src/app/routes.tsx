import { Navigate, Route } from 'react-router-dom'
import { RequireSession } from './guards/RequireSession'
import { Home } from '../pages/home/index'
import { ChapterLibrary } from '../pages/chapter-library/index'
import { Practice } from '../pages/practice/index'
import { PracticeHub } from '../pages/practice/hub'
import { PracticeBuilder } from '../pages/practice/builder'
import { StudentLogin } from '../pages/student-login/index'
import { StudyPlanner } from '../pages/study-planner/index'
import { Dashboard } from '../pages/dashboard/index'
import { Tools } from '../pages/tools/index'
import { ChapterPreview } from '../pages/chapter-preview/index'
import { Mocks } from '../pages/mocks/index'
import { Performance } from '../pages/mocks/performance'
import { CreateMock } from '../pages/create-mock/index'
import { MockAttempt } from '../pages/mock-attempt/index'
import { Mistakes } from '../pages/mistakes/index'
import { Flashcards } from '../pages/flashcards/index'
import { ChapterReader } from '../pages/chapter-reader/index'
import { StudentProfile } from '../pages/student-profile/index'
import { Pricing } from '../pages/pricing/index'
import { Billing } from '../pages/pricing/billing'
import { GrandMock } from '../pages/mocks/grand'
import { Tutor } from '../pages/tutor'
import { Refer, StudentSearch } from '../pages/student-tools'
import { Welcome } from '../pages/student-profile/welcome'
import { CourseCatalog, PublicResources } from '../pages/public-resources'
import { EligibilityCalculator } from '../pages/eligibility-calculator/index'
import { OrientationGuide } from '../pages/orientation-guide/index'
import { LastWeek, LearningResources, Radio, RevisionPacks } from '../pages/learning-resources/index'
import { Masterclass } from '../pages/learning-resources/videos'
import { Saved } from '../pages/saved'
import { DailyChallenge } from '../pages/daily-challenge/index'
import { Notifications } from '../pages/notifications/index'
import { RevisionPack } from '../pages/revision-pack/index'
import { RecallBank } from '../pages/recall-bank/index'

export const studentRoutes = <>
  <Route path="/" element={<Home/>}/>
  <Route path="/pricing" element={<Pricing/>}/>
  <Route path="/login" element={<StudentLogin/>}/>
  <Route path="/signup" element={<StudentLogin signup/>}/>
  <Route path="/mrcs-part-a" element={<CourseCatalog/>}/>
  <Route path="/mrcs-part-a/:chapter" element={<CourseCatalog/>}/>
  <Route path="/mrcs-part-b" element={<PublicResources page="part-b"/>}/>
  <Route path="/mrcs-exam-dates" element={<PublicResources page="dates"/>}/>
  <Route path="/guides/rcs-england-vs-edinburgh-vs-glasgow-vs-ireland" element={<PublicResources page="college"/>}/>
  <Route path="/about" element={<PublicResources page="about"/>}/>
  <Route path="/contact" element={<PublicResources page="contact"/>}/>
  <Route path="/faq" element={<PublicResources page="faq"/>}/>
  <Route path="/blog" element={<PublicResources page="blog"/>}/>
  <Route path="/radio" element={<PublicResources page="radio"/>}/>
  <Route path="/privacy" element={<PublicResources page="privacy"/>}/>
  <Route path="/terms" element={<PublicResources page="terms"/>}/>
  <Route path="/refunds" element={<PublicResources page="refunds"/>}/>
  <Route path="/delivery" element={<PublicResources page="delivery"/>}/>
  <Route path="/free" element={<PublicResources page="free"/>}/>
  <Route path="/tools/mrcs-eligibility-calculator" element={<EligibilityCalculator/>}/>
  <Route path="/tools/eligibility" element={<EligibilityCalculator/>}/>
  <Route path="/tools/orientation" element={<OrientationGuide/>}/>
  <Route path="/app/resources" element={<RequireSession><LearningResources/></RequireSession>}/>
  <Route path="/app/resources/revision-packs/:code" element={<RequireSession><RevisionPack/></RequireSession>}/>
  <Route path="/app/resources/recalls/:source" element={<RequireSession><RecallBank/></RequireSession>}/>
  <Route path="/app/revise" element={<RequireSession><RevisionPacks/></RequireSession>}/>
  <Route path="/app/revise/:code" element={<RequireSession><RevisionPack/></RequireSession>}/>
  <Route path="/app/recalls" element={<RequireSession><RecallBank key="recall" bank="recall"/></RequireSession>}/>
  <Route path="/app/fawzia" element={<RequireSession><RecallBank key="fawzia" bank="fawzia"/></RequireSession>}/>
  <Route path="/app/videos" element={<RequireSession><Masterclass/></RequireSession>}/>
  <Route path="/app/audio" element={<RequireSession><Radio/></RequireSession>}/>
  <Route path="/app/lastweek" element={<RequireSession><LastWeek/></RequireSession>}/>
  <Route path="/app/saved" element={<RequireSession><Saved/></RequireSession>}/>
  <Route path="/app/daily-quiz" element={<RequireSession><DailyChallenge key="quiz"/></RequireSession>}/>
  <Route path="/app/daily-mock" element={<RequireSession><DailyChallenge key="mock" mock/></RequireSession>}/>
  <Route path="/app/daily" element={<Navigate to="/app/daily-quiz" replace/>}/>
  <Route path="/app/mocks/daily" element={<Navigate to="/app/daily-mock" replace/>}/>
  <Route path="/course" element={<Navigate to="/app/chapters" replace/>}/>
  <Route path="/course/:chapter" element={<RequireSession><ChapterPreview/></RequireSession>}/>
  <Route path="/tools" element={<RequireSession><Tools/></RequireSession>}/>
  <Route path="/tools/planner" element={<RequireSession><StudyPlanner/></RequireSession>}/>
  <Route path="/study-plan" element={<Navigate to="/tools/planner" replace/>}/>
  <Route path="/app" element={<RequireSession><Dashboard/></RequireSession>}/>
  <Route path="/app/welcome" element={<RequireSession><Welcome/></RequireSession>}/>
  <Route path="/app/search" element={<RequireSession><StudentSearch/></RequireSession>}/>
  <Route path="/app/tutor" element={<RequireSession><Tutor/></RequireSession>}/>
  <Route path="/app/refer" element={<RequireSession><Refer/></RequireSession>}/>
  <Route path="/app/plan" element={<Navigate to="/tools/planner" replace/>}/>
  <Route path="/app/learn" element={<Navigate to="/app/chapters" replace/>}/>
  <Route path="/app/learn/:code" element={<RequireSession><ChapterReader byCode/></RequireSession>}/>
  <Route path="/app/practice" element={<RequireSession><PracticeHub/></RequireSession>}/>
  <Route path="/app/practice/new" element={<RequireSession><PracticeBuilder/></RequireSession>}/>
  <Route path="/app/practice/:id" element={<RequireSession><MockAttempt/></RequireSession>}/>
  <Route path="/app/chapters" element={<RequireSession><ChapterLibrary/></RequireSession>}/>
  <Route path="/app/chapters/:id" element={<RequireSession><ChapterReader/></RequireSession>}/>
  <Route path="/app/mocks" element={<RequireSession><Mocks/></RequireSession>}/>
  <Route path="/app/mocks/new" element={<RequireSession><CreateMock/></RequireSession>}/>
  <Route path="/app/mocks/custom" element={<Navigate to="/app/mocks/new" replace/>}/>
  <Route path="/app/mocks/grand" element={<RequireSession><GrandMock/></RequireSession>}/>
  <Route path="/app/mocks/:id" element={<RequireSession><MockAttempt/></RequireSession>}/>
  <Route path="/app/attempts/:id" element={<RequireSession><MockAttempt/></RequireSession>}/>
  <Route path="/app/attempts/:id/review" element={<RequireSession><MockAttempt/></RequireSession>}/>
  <Route path="/app/results" element={<RequireSession><Performance/></RequireSession>}/>
  <Route path="/app/results/:id" element={<RequireSession><MockAttempt/></RequireSession>}/>
  <Route path="/app/stats" element={<Navigate to="/app/results" replace/>}/>
  <Route path="/app/mistakes" element={<RequireSession><Mistakes/></RequireSession>}/>
  <Route path="/app/flashcards" element={<RequireSession><Flashcards/></RequireSession>}/>
  <Route path="/app/profile" element={<RequireSession><StudentProfile/></RequireSession>}/>
  <Route path="/app/me" element={<Navigate to="/app/profile" replace/>}/>
  <Route path="/app/notifications" element={<RequireSession><Notifications/></RequireSession>}/>
  <Route path="/app/inbox" element={<Navigate to="/app/notifications" replace/>}/>
  <Route path="/app/billing" element={<RequireSession><Billing/></RequireSession>}/>
  <Route path="/tools/flashcards" element={<RequireSession><Flashcards/></RequireSession>}/>
  <Route path="/study/library" element={<Navigate to="/app/chapters" replace/>}/>
  <Route path="/practice" element={<RequireSession><Practice/></RequireSession>}/>
  <Route path="/sign-in" element={<StudentLogin/>}/>
</>
