import { lazy } from 'react'
import { Navigate, Route } from 'react-router-dom'
import { RequireSession } from './guards/RequireSession'

const Home = lazy(() => import('../pages/home/index').then(m => ({ default: m.Home })))
const ChapterLibrary = lazy(() => import('../pages/chapter-library/index').then(m => ({ default: m.ChapterLibrary })))
const Practice = lazy(() => import('../pages/practice/index').then(m => ({ default: m.Practice })))
const PracticeHub = lazy(() => import('../pages/practice/hub').then(m => ({ default: m.PracticeHub })))
const PracticeBuilder = lazy(() => import('../pages/practice/builder').then(m => ({ default: m.PracticeBuilder })))
const StudentLogin = lazy(() => import('../pages/student-login/index').then(m => ({ default: m.StudentLogin })))
const StudyPlanner = lazy(() => import('../pages/study-planner/index').then(m => ({ default: m.StudyPlanner })))
const Dashboard = lazy(() => import('../pages/dashboard/index').then(m => ({ default: m.Dashboard })))
const Tools = lazy(() => import('../pages/tools/index').then(m => ({ default: m.Tools })))
const ChapterPreview = lazy(() => import('../pages/chapter-preview/index').then(m => ({ default: m.ChapterPreview })))
const Mocks = lazy(() => import('../pages/mocks/index').then(m => ({ default: m.Mocks })))
const Performance = lazy(() => import('../pages/mocks/performance').then(m => ({ default: m.Performance })))
const CreateMock = lazy(() => import('../pages/create-mock/index').then(m => ({ default: m.CreateMock })))
const MockAttempt = lazy(() => import('../pages/mock-attempt/index').then(m => ({ default: m.MockAttempt })))
const Mistakes = lazy(() => import('../pages/mistakes/index').then(m => ({ default: m.Mistakes })))
const Flashcards = lazy(() => import('../pages/flashcards/index').then(m => ({ default: m.Flashcards })))
const ChapterReader = lazy(() => import('../pages/chapter-reader/index').then(m => ({ default: m.ChapterReader })))
const StudentProfile = lazy(() => import('../pages/student-profile/index').then(m => ({ default: m.StudentProfile })))
const Pricing = lazy(() => import('../pages/pricing/index').then(m => ({ default: m.Pricing })))
const GrandMock = lazy(() => import('../pages/mocks/grand').then(m => ({ default: m.GrandMock })))
const Tutor = lazy(() => import('../pages/tutor').then(m => ({ default: m.Tutor })))
const Refer = lazy(() => import('../pages/student-tools').then(m => ({ default: m.Refer })))
const StudentSearch = lazy(() => import('../pages/student-tools').then(m => ({ default: m.StudentSearch })))
const Welcome = lazy(() => import('../pages/student-profile/welcome').then(m => ({ default: m.Welcome })))
const CourseCatalog = lazy(() => import('../pages/public-resources').then(m => ({ default: m.CourseCatalog })))
const PublicResources = lazy(() => import('../pages/public-resources').then(m => ({ default: m.PublicResources })))
const EligibilityCalculator = lazy(() => import('../pages/eligibility-calculator/index').then(m => ({ default: m.EligibilityCalculator })))
const OrientationGuide = lazy(() => import('../pages/orientation-guide/index').then(m => ({ default: m.OrientationGuide })))
const LastWeek = lazy(() => import('../pages/learning-resources/index').then(m => ({ default: m.LastWeek })))
const LearningResources = lazy(() => import('../pages/learning-resources/index').then(m => ({ default: m.LearningResources })))
const Radio = lazy(() => import('../pages/learning-resources/index').then(m => ({ default: m.Radio })))
const RevisionPacks = lazy(() => import('../pages/learning-resources/index').then(m => ({ default: m.RevisionPacks })))
const Masterclass = lazy(() => import('../pages/learning-resources/videos').then(m => ({ default: m.Masterclass })))
const Saved = lazy(() => import('../pages/saved').then(m => ({ default: m.Saved })))
const DailyChallenge = lazy(() => import('../pages/daily-challenge/index').then(m => ({ default: m.DailyChallenge })))
const DailyMock = lazy(() => import('../pages/daily-challenge/index').then(m => ({ default: m.DailyMock })))
const Notifications = lazy(() => import('../pages/notifications/index').then(m => ({ default: m.Notifications })))
const RevisionPack = lazy(() => import('../pages/revision-pack/index').then(m => ({ default: m.RevisionPack })))
const RecallBank = lazy(() => import('../pages/recall-bank/index').then(m => ({ default: m.RecallBank })))

export const studentRoutes = <>
  <Route path="/" element={<Home/>}/>
  <Route path="/pricing" element={<Pricing/>}/>
  <Route path="/login" element={<StudentLogin/>}/>
  <Route path="/signup" element={<StudentLogin/>}/>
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
  <Route path="/app/daily-mock" element={<RequireSession><DailyMock/></RequireSession>}/>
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
  <Route path="/app/mocks/custom" element={<RequireSession><CreateMock/></RequireSession>}/>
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
  <Route path="/app/billing" element={<Navigate to="/pricing" replace/>}/>
  <Route path="/tools/flashcards" element={<RequireSession><Flashcards/></RequireSession>}/>
  <Route path="/study/library" element={<Navigate to="/app/chapters" replace/>}/>
  <Route path="/practice" element={<RequireSession><Practice/></RequireSession>}/>
  <Route path="/sign-in" element={<StudentLogin/>}/>
</>
