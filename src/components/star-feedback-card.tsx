import { STAR_PARTS, type StarFeedback } from '@/lib/star-feedback';

export function StarFeedbackCard({ feedback }: { feedback: StarFeedback }) {
  return <article className="star-feedback" aria-label="STAR feedback">
    <div className="star-feedback-heading"><h3>Answer feedback</h3><p className="star-score"><strong>{feedback.score}</strong> / 10</p></div>
    {(feedback.whats_right || feedback.whats_wrong || feedback.how_to_improve) && (
      <div className="feedback-coaching">
        {feedback.whats_right && <div className="feedback-block"><h4>What’s right</h4><p>{feedback.whats_right}</p></div>}
        {feedback.whats_wrong && <div className="feedback-block"><h4>What’s wrong</h4><p>{feedback.whats_wrong}</p></div>}
        {feedback.how_to_improve && <div className="feedback-block"><h4>How to respond better</h4><p>{feedback.how_to_improve}</p></div>}
      </div>
    )}
    <dl className="star-rows">{STAR_PARTS.map(part => <div className="star-row" key={part}>
      <dt>{part}</dt><dd><span className={`status-badge status-${feedback[part].status === 'Clear' ? 'covered' : feedback[part].status === 'Weak' ? 'buried' : 'missing'}`}>{feedback[part].status}</span><p>{feedback[part].why}</p></dd>
    </div>)}</dl>
    <div className="star-vague"><h4>Vague claims</h4>{feedback.vague_claims.length ? <ul>{feedback.vague_claims.map((claim, i) => <li key={i}><blockquote>“{claim.phrase}”</blockquote><p>{claim.detail_question}</p></li>)}</ul> : <p className="text-muted-foreground">None identified.</p>}</div>
  </article>;
}