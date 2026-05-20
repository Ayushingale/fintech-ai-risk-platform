import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  CircularProgress,
  Chip,
  Divider,
  Grid,
  Card,
  CardContent,
  Avatar,
  Fade,
  Grow,
  LinearProgress,
  IconButton,
  alpha,
  Collapse,
} from '@mui/material';
import {
  Science,
  Send,
  ArrowBack,
  TrendingUp,
  TrendingDown,
  Warning,
  Info,
  AccountBalance,
  Computer,
  LocalShipping,
  Bolt,
  ShoppingCart,
  Assessment,
  Visibility,
  Person,
  Gavel,
  DarkMode,
  LightMode,
  ExpandMore,
  ExpandLess,
  ErrorOutline,
  CheckCircle,
} from '@mui/icons-material';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { evaluateSandbox } from '../services/api';

const Sandbox = () => {
  const navigate = useNavigate();
  const [policyText, setPolicyText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [animate, setAnimate] = useState(true);
  const [expandedSector, setExpandedSector] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? saved === 'true' : false;
  });

  const bgColor = darkMode ? '#0a1929' : '#f8fafc';
  const paperBg = darkMode ? '#1e293b' : '#ffffff';
  const textColor = darkMode ? '#f1f5f9' : '#0f172a';
  const textSecondary = darkMode ? '#94a3b8' : '#475569';
  const borderColor = darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
  const hoverBg = darkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)';

  const sectorIcons = {
    Banking: <AccountBalance />,
    IT: <Computer />,
    FMCG: <ShoppingCart />,
    Logistics: <LocalShipping />,
    Energy: <Bolt />,
  };

  const impactColors = {
    critical: { main: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.3)', label: 'CRITICAL' },
    high: { main: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.3)', label: 'HIGH' },
    medium: { main: '#eab308', bg: 'rgba(234,179,8,0.08)', border: 'rgba(234,179,8,0.3)', label: 'MEDIUM' },
    low: { main: '#22c55e', bg: 'rgba(34,197,94,0.08)', border: 'rgba(34,197,94,0.3)', label: 'LOW' },
  };

  const handleSubmit = async () => {
    if (!policyText.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setExpandedSector(null);
    try {
      const data = await evaluateSandbox(policyText);
      if (data.error) setError(data.error);
      else setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to evaluate policy');
    } finally {
      setLoading(false);
    }
  };

  const examplePolicies = [
    "RBI announces emergency rate cut of 50 basis points to combat economic slowdown",
    "Major telecom company files for bankruptcy after failed 5G spectrum bid",
    "SEBI tightens margin requirements for derivative trading effective immediately",
    "Government announces sweeping new data privacy regulations for fintech companies",
    "Large public sector bank reports massive NPA surge and potential fraud investigation",
  ];

  const getConfidenceColor = (conf) => {
    if (conf >= 0.8) return '#22c55e';
    if (conf >= 0.5) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <Fade in={animate} timeout={800}>
      <Box sx={{ bgcolor: bgColor, minHeight: '100vh', py: 4, transition: 'background-color 0.3s ease' }}>
        <Container maxWidth="lg">
          {/* Header */}
          <Grow in={animate} timeout={600}>
            <Paper elevation={darkMode ? 4 : 1} sx={{
              p: 3, mb: 4, borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}`,
              background: darkMode
                ? 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)'
                : 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)',
            }}>
              <Box display="flex" justifyContent="space-between" alignItems="center">
                <Box display="flex" alignItems="center" gap={2}>
                  <Avatar sx={{
                    bgcolor: 'transparent', background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    width: 52, height: 52, boxShadow: '0 4px 14px rgba(99,102,241,0.4)',
                  }}><Science /></Avatar>
                  <Box>
                    <Typography variant="h5" fontWeight="700" sx={{ color: textColor }}>Policy Maker Sandbox</Typography>
                    <Typography variant="body2" sx={{ color: textSecondary }}>
                      Deep risk analysis through the NLP/ML pipeline — see exactly WHERE risk hits
                    </Typography>
                  </Box>
                </Box>
                <Box display="flex" gap={1}>
                  <IconButton onClick={() => setDarkMode(!darkMode)} sx={{ color: textSecondary }}>
                    {darkMode ? <LightMode /> : <DarkMode />}
                  </IconButton>
                  <Button variant="outlined" startIcon={<ArrowBack />} onClick={() => navigate('/dashboard')}
                    sx={{ borderRadius: 2, borderColor, color: textColor, '&:hover': { borderColor: '#6366f1', bgcolor: hoverBg } }}>
                    Dashboard
                  </Button>
                </Box>
              </Box>
            </Paper>
          </Grow>

          {/* Input Section */}
          <Grow in={animate} timeout={800}>
            <Paper elevation={darkMode ? 4 : 1} sx={{ p: 4, mb: 4, borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}` }}>
              <Box display="flex" alignItems="center" gap={1} mb={2}>
                <Gavel sx={{ color: '#6366f1' }} />
                <Typography variant="h6" fontWeight="600" sx={{ color: textColor }}>Enter Policy Notice</Typography>
              </Box>
              <Divider sx={{ mb: 3, borderColor }} />
              <TextField fullWidth multiline rows={4}
                placeholder="Type or paste a policy notice, regulatory announcement, or financial event description..."
                value={policyText} onChange={(e) => setPolicyText(e.target.value)} variant="outlined"
                sx={{
                  mb: 2,
                  '& .MuiOutlinedInput-root': {
                    bgcolor: hoverBg, color: textColor, borderRadius: 2, fontSize: '1rem',
                    '& fieldset': { borderColor }, '&:hover fieldset': { borderColor: '#6366f1' },
                    '&.Mui-focused fieldset': { borderColor: '#6366f1' },
                  },
                  '& .MuiInputBase-input::placeholder': { color: textSecondary, opacity: 1 },
                }}
              />
              <Box mb={3}>
                <Typography variant="caption" sx={{ color: textSecondary, mb: 1, display: 'block' }}>Try an example:</Typography>
                <Box display="flex" flexWrap="wrap" gap={1}>
                  {examplePolicies.map((ex, i) => (
                    <Chip key={i} label={ex.length > 60 ? ex.substring(0, 60) + '...' : ex} size="small"
                      onClick={() => setPolicyText(ex)}
                      sx={{
                        cursor: 'pointer', bgcolor: hoverBg, color: textSecondary,
                        border: `1px solid ${borderColor}`,
                        '&:hover': { bgcolor: alpha('#6366f1', 0.1), borderColor: '#6366f1', color: '#6366f1' },
                        transition: 'all 0.2s',
                      }}
                    />
                  ))}
                </Box>
              </Box>
              <Button variant="contained" size="large"
                endIcon={loading ? <CircularProgress size={20} color="inherit" /> : <Send />}
                onClick={handleSubmit} disabled={loading || !policyText.trim()}
                sx={{
                  borderRadius: 2, px: 5, py: 1.5,
                  background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                  boxShadow: '0 4px 14px rgba(99,102,241,0.4)', fontWeight: 600, fontSize: '1rem',
                  '&:hover': { background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' },
                  '&:disabled': { opacity: 0.6 },
                }}>
                {loading ? 'Analyzing...' : 'Evaluate Risk'}
              </Button>
            </Paper>
          </Grow>

          {loading && (
            <Paper sx={{ mb: 4, borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}`, overflow: 'hidden' }}>
              <LinearProgress sx={{ height: 4, '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg, #6366f1, #8b5cf6)' } }} />
              <Box p={3} textAlign="center">
                <Typography variant="body1" sx={{ color: textSecondary }}>Running through 7-Layer NLP/ML Pipeline...</Typography>
                <Typography variant="caption" sx={{ color: textSecondary }}>
                  spaCy NER &rarr; SentenceBERT &rarr; XGBoost &rarr; Random Forest &rarr; LogReg &rarr; SHAP
                </Typography>
              </Box>
            </Paper>
          )}

          {error && (
            <Paper sx={{ p: 3, mb: 4, borderRadius: 3, bgcolor: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.3)' }}>
              <Typography color="error" fontWeight="600">Analysis Error</Typography>
              <Typography variant="body2" sx={{ color: textSecondary, mt: 1 }}>{error}</Typography>
            </Paper>
          )}

          {result && (
            <Fade in timeout={600}>
              <Box>
                {/* Risk Narrative Banner */}
                <Grow in timeout={500}>
                  <Paper elevation={darkMode ? 4 : 1} sx={{
                    p: 3, mb: 4, borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}`,
                    borderLeft: `4px solid ${impactColors[result.risk_assessment?.severity?.value]?.main || '#6366f1'}`,
                  }}>
                    <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                      <ErrorOutline sx={{ color: impactColors[result.risk_assessment?.severity?.value]?.main || '#6366f1' }} />
                      <Typography variant="h6" fontWeight="700" sx={{ color: textColor }}>
                        Risk Intelligence Summary
                      </Typography>
                    </Box>
                    <Typography variant="body1" sx={{ color: textColor, lineHeight: 1.8, mb: 2 }}>
                      {result.risk_narrative || 'No narrative available.'}
                    </Typography>
                    {result.event_summary && (
                      <Chip label={result.event_summary} size="small"
                        sx={{ bgcolor: hoverBg, color: textSecondary, border: `1px solid ${borderColor}` }} />
                    )}
                  </Paper>
                </Grow>

                {/* Risk Assessment Cards */}
                <Grid container spacing={3} mb={4}>
                  {[
                    {
                      label: 'Event Type', icon: <Assessment />,
                      value: result.risk_assessment?.event_type?.value || 'N/A',
                      confidence: result.risk_assessment?.event_type?.confidence || 0,
                      gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    },
                    {
                      label: 'Risk Severity', icon: <Warning />,
                      value: result.risk_assessment?.severity?.value || 'N/A',
                      confidence: result.risk_assessment?.severity?.confidence || 0,
                      gradient: result.risk_assessment?.severity?.value === 'high'
                        ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
                        : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                    },
                    {
                      label: 'Impact Duration', icon: <TrendingUp />,
                      value: result.risk_assessment?.duration?.value?.replace('_', ' ') || 'N/A',
                      confidence: result.risk_assessment?.duration?.confidence || 0,
                      gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
                    },
                  ].map((card, idx) => (
                    <Grid size={{ xs: 12, md: 4 }} key={card.label}>
                      <Grow in timeout={600 + idx * 150}>
                        <Card elevation={darkMode ? 6 : 2} sx={{
                          borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}`, overflow: 'hidden',
                          transition: 'transform 0.2s, box-shadow 0.2s',
                          '&:hover': { transform: 'translateY(-4px)', boxShadow: darkMode ? '0 12px 40px rgba(0,0,0,0.5)' : '0 12px 40px rgba(0,0,0,0.1)' },
                        }}>
                          <Box sx={{ height: 4, background: card.gradient }} />
                          <CardContent sx={{ p: 3 }}>
                            <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
                              <Typography variant="overline" sx={{ color: textSecondary, letterSpacing: 1.2 }}>{card.label}</Typography>
                              <Avatar sx={{ width: 36, height: 36, background: card.gradient, boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>{card.icon}</Avatar>
                            </Box>
                            <Typography variant="h4" fontWeight="800" sx={{ color: textColor, textTransform: 'capitalize', mb: 2 }}>{card.value}</Typography>
                            <Box>
                              <Box display="flex" justifyContent="space-between" mb={0.5}>
                                <Typography variant="caption" sx={{ color: textSecondary }}>Confidence</Typography>
                                <Typography variant="caption" fontWeight="700" sx={{ color: getConfidenceColor(card.confidence) }}>
                                  {(card.confidence * 100).toFixed(1)}%
                                </Typography>
                              </Box>
                              <LinearProgress variant="determinate" value={card.confidence * 100} sx={{
                                height: 6, borderRadius: 3,
                                bgcolor: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                                '& .MuiLinearProgress-bar': { background: card.gradient, borderRadius: 3 },
                              }} />
                            </Box>
                          </CardContent>
                        </Card>
                      </Grow>
                    </Grid>
                  ))}
                </Grid>

                {/* Deep Sector Impact Analysis */}
                {result.sector_impacts && result.sector_impacts.length > 0 && (
                  <Grow in timeout={900}>
                    <Paper elevation={darkMode ? 4 : 1} sx={{ p: 3, mb: 4, borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}` }}>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <TrendingDown sx={{ color: '#ef4444' }} />
                        <Typography variant="h6" fontWeight="600" sx={{ color: textColor }}>
                          Sector-Level Impact Breakdown
                        </Typography>
                        <Chip label={`${result.sector_impacts.length} sectors affected`} size="small"
                          sx={{ ml: 'auto', bgcolor: 'rgba(239,68,68,0.1)', color: '#ef4444', fontWeight: 600 }} />
                      </Box>
                      <Divider sx={{ mb: 3, borderColor }} />

                      {result.sector_impacts.map((sector, idx) => {
                        const impact = impactColors[sector.impact_level] || impactColors.medium;
                        const isExpanded = expandedSector === idx;
                        return (
                          <Paper key={idx} elevation={0} sx={{
                            mb: 2, borderRadius: 2, border: `1px solid ${impact.border}`,
                            bgcolor: isExpanded ? impact.bg : 'transparent',
                            transition: 'all 0.3s ease',
                            '&:hover': { bgcolor: impact.bg },
                          }}>
                            <Box sx={{ p: 2, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 2 }}
                              onClick={() => setExpandedSector(isExpanded ? null : idx)}>
                              <Avatar sx={{ bgcolor: impact.bg, color: impact.main, width: 40, height: 40 }}>
                                {sectorIcons[sector.name] || <Assessment />}
                              </Avatar>
                              <Box flex={1}>
                                <Box display="flex" alignItems="center" gap={1}>
                                  <Typography variant="subtitle1" fontWeight="700" sx={{ color: textColor }}>
                                    {sector.name}
                                  </Typography>
                                  <Chip label={impact.label} size="small" sx={{
                                    bgcolor: impact.bg, color: impact.main, fontWeight: 700, fontSize: '0.65rem',
                                    border: `1px solid ${impact.border}`, height: 22,
                                  }} />
                                </Box>
                                <Typography variant="body2" sx={{ color: textSecondary, mt: 0.3 }}>
                                  {sector.pain_points?.[0] || ''}
                                </Typography>
                              </Box>
                              <IconButton size="small" sx={{ color: textSecondary }}>
                                {isExpanded ? <ExpandLess /> : <ExpandMore />}
                              </IconButton>
                            </Box>

                            <Collapse in={isExpanded}>
                              <Box sx={{ px: 2, pb: 2.5 }}>
                                <Divider sx={{ mb: 2, borderColor }} />

                                {/* Risk Narrative */}
                                <Box sx={{ p: 2, mb: 2, borderRadius: 2, bgcolor: darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
                                  <Typography variant="subtitle2" fontWeight="600" sx={{ color: impact.main, mb: 0.5 }}>
                                    What This Means
                                  </Typography>
                                  <Typography variant="body2" sx={{ color: textColor, lineHeight: 1.7 }}>
                                    {sector.risk_narrative}
                                  </Typography>
                                </Box>

                                {/* Pain Points */}
                                <Typography variant="subtitle2" fontWeight="600" sx={{ color: textSecondary, mb: 1 }}>
                                  Key Pain Points
                                </Typography>
                                <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                                  {(sector.pain_points || []).map((p, i) => (
                                    <Chip key={i} label={p} size="small" variant="outlined" sx={{
                                      borderColor: impact.border, color: textColor, fontSize: '0.75rem',
                                    }} />
                                  ))}
                                </Box>

                                {/* Stocks Affected */}
                                {sector.stocks_affected && (
                                  <Box sx={{ p: 1.5, borderRadius: 1.5, bgcolor: darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', border: `1px solid ${borderColor}` }}>
                                    <Typography variant="caption" fontWeight="600" sx={{ color: textSecondary }}>
                                      POTENTIALLY AFFECTED:
                                    </Typography>
                                    <Typography variant="body2" sx={{ color: impact.main, fontWeight: 600, mt: 0.3 }}>
                                      {sector.stocks_affected}
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                            </Collapse>
                          </Paper>
                        );
                      })}
                    </Paper>
                  </Grow>
                )}

                {/* NLP Tuples + SHAP */}
                <Grid container spacing={3} mb={4}>
                  <Grid size={{ xs: 12, md: 5 }}>
                    <Paper elevation={darkMode ? 4 : 1} sx={{ p: 3, borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}`, height: '100%' }}>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <Person sx={{ color: '#6366f1' }} />
                        <Typography variant="h6" fontWeight="600" sx={{ color: textColor }}>NLP Extraction</Typography>
                      </Box>
                      <Divider sx={{ mb: 2, borderColor }} />
                      <Typography variant="subtitle2" sx={{ color: textSecondary, mb: 1 }}>Actors Identified</Typography>
                      <Box display="flex" flexWrap="wrap" gap={1} mb={2}>
                        {(result.nlp_tuples?.actors || []).length > 0
                          ? result.nlp_tuples.actors.map((a, i) => (
                              <Chip key={i} label={a} size="small" sx={{ bgcolor: alpha('#6366f1', 0.1), color: '#6366f1', fontWeight: 600, border: '1px solid rgba(99,102,241,0.3)' }} />
                            ))
                          : <Typography variant="body2" sx={{ color: textSecondary, fontStyle: 'italic' }}>No named entities detected</Typography>
                        }
                      </Box>
                      <Typography variant="subtitle2" sx={{ color: textSecondary, mb: 1 }}>Actions Detected</Typography>
                      <Box display="flex" flexWrap="wrap" gap={1}>
                        {(result.nlp_tuples?.actions || []).length > 0
                          ? result.nlp_tuples.actions.map((a, i) => (
                              <Chip key={i} label={a} size="small" sx={{ bgcolor: alpha('#8b5cf6', 0.1), color: '#8b5cf6', fontWeight: 600, border: '1px solid rgba(139,92,246,0.3)' }} />
                            ))
                          : <Typography variant="body2" sx={{ color: textSecondary, fontStyle: 'italic' }}>No action verbs detected</Typography>
                        }
                      </Box>
                    </Paper>
                  </Grid>

                  <Grid size={{ xs: 12, md: 7 }}>
                    <Paper elevation={darkMode ? 4 : 1} sx={{ p: 3, borderRadius: 3, bgcolor: paperBg, border: `1px solid ${borderColor}`, height: '100%' }}>
                      <Box display="flex" alignItems="center" gap={1} mb={2}>
                        <Visibility sx={{ color: '#22c55e' }} />
                        <Typography variant="h6" fontWeight="600" sx={{ color: textColor }}>SHAP Feature Importance</Typography>
                      </Box>
                      <Divider sx={{ mb: 2, borderColor }} />
                      {result.explainability?.top_features?.length > 0 ? (
                        <ResponsiveContainer width="100%" height={250}>
                          <BarChart
                            data={result.explainability.top_features.map(f => ({
                              name: f.name.length > 18 ? f.name.substring(0, 18) + '...' : f.name,
                              value: parseFloat(f.shap_value.toFixed(4)),
                            }))}
                            layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke={borderColor} />
                            <XAxis type="number" tick={{ fontSize: 11, fill: textSecondary }} />
                            <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: textSecondary }} width={90} />
                            <RechartsTooltip contentStyle={{
                              backgroundColor: paperBg, color: textColor,
                              border: `1px solid ${borderColor}`, borderRadius: '8px',
                            }} />
                            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                              {result.explainability.top_features.map((_, idx) => (
                                <Cell key={idx} fill={['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'][idx] || '#6366f1'} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <Typography variant="body2" sx={{ color: textSecondary, textAlign: 'center', py: 4 }}>No SHAP data available.</Typography>
                      )}
                    </Paper>
                  </Grid>
                </Grid>
              </Box>
            </Fade>
          )}
        </Container>
      </Box>
    </Fade>
  );
};

export default Sandbox;
