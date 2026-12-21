import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Send, Info, Award } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import InterviewQuestion from '../components/InterviewQuestion';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';

export default function InterviewPrepPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [careers, setCareers] = useState([]);
  const [selectedCareerId, setSelectedCareerId] = useState(searchParams.get('careerId') || '');
  const [questions, setQuestions] = useState([]);
  const [evaluationNote, setEvaluationNote] = useState('');
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadQuestions = useCallback(async (careerId) => {
    if (!careerId) return;
    setLoadingQuestions(true);
    setError('');
    try {
      const { data } = await api.get(`/interview/questions/${careerId}`);
      setQuestions(data.questions || []);
      setEvaluationNote(data.evaluation_note || '');
      setAnswers({});
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const [careersRes, profileRes] = await Promise.all([
          api.get('/careers'),
          api.get('/profile'),
        ]);
        const list = careersRes.data.careers || [];
        setCareers(list);

        let initialId = searchParams.get('careerId');
        if (!initialId && profileRes.data.profile?.target_career) {
          const match = list.find(
            (c) => c.career_name.toLowerCase() === profileRes.data.profile.target_career.toLowerCase()
          );
          if (match) initialId = String(match.id);
        }
        if (!initialId && list.length > 0) initialId = String(list[0].id);

        if (initialId) {
          setSelectedCareerId(initialId);
          await loadQuestions(initialId);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [searchParams, loadQuestions]);

  const handleAnswerChange = (questionId, text) => {
    setAnswers((prev) => ({ ...prev, [questionId]: text }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const formatted = Object.entries(answers)
      .filter(([, text]) => String(text || '').trim().length > 0)
      .map(([qId, text]) => ({
        question_id: Number(qId),
        user_answer: String(text).trim(),
      }));

    if (formatted.length === 0) {
      return setError('Please write an answer to at least one question before submitting.');
    }

    setSubmitting(true);
    try {
      const { data } = await api.post('/interview/submit', {
        career_id: Number(selectedCareerId),
        answers: formatted,
      });
      toast.success('Interview answers evaluated and saved!');
      navigate(`/interview/results/${data.attempt.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading interview preparation module..." />;

  const answeredCount = questions.filter((q) => String(answers[q.id] || '').trim().length > 0).length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Interview Preparation</h1>
          <p className="page-desc">
            Practice career-specific fundamental, technical, practical scenario, problem-solving, and HR questions.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => navigate('/interview/results')}
        >
          <Award size={15} /> View Past Results
        </button>
      </div>

      <div className="alert alert-info mb-4" style={{ fontSize: '0.84rem' }}>
        <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Transparent Rule-Based Evaluation:</strong>{' '}
          {evaluationNote ||
            'Your answers are scored out of 10 using completeness (0–2 pts), expected concept coverage (0–6 pts), and explanatory clarity/structure (0–2 pts). This is deterministic rule-based evaluation, not an external AI language model.'}
        </div>
      </div>

      <div className="card mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div style={{ flex: '1 1 280px', maxWidth: 420 }}>
            <label className="form-label" htmlFor="iv-career">
              Career Role
            </label>
            <select
              id="iv-career"
              className="form-control mt-2"
              value={selectedCareerId}
              onChange={(e) => {
                setSelectedCareerId(e.target.value);
                loadQuestions(e.target.value);
              }}
            >
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.career_name} ({c.domain})
                </option>
              ))}
            </select>
          </div>
          <div className="text-sm font-semibold text-muted" style={{ marginTop: 20 }}>
            {answeredCount} of {questions.length} question{questions.length === 1 ? '' : 's'} answered
          </div>
        </div>
      </div>

      <ErrorMessage message={error} />

      {loadingQuestions ? (
        <LoadingSpinner text="Loading role-specific questions..." />
      ) : (
        <form onSubmit={handleSubmit}>
          {questions.map((q, idx) => (
            <InterviewQuestion
              key={q.id}
              question={q}
              index={idx}
              value={answers[q.id] || ''}
              onChange={handleAnswerChange}
            />
          ))}

          <div className="card flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-muted">
              Submit all answered questions to receive detailed scores, missed concepts, and improvement advice.
            </span>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || answeredCount === 0}>
              <Send size={16} /> {submitting ? 'Evaluating...' : `Submit & Evaluate (${answeredCount})`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
