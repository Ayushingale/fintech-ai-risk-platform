import React, { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogTitle, Box, Typography, Chip, Divider,
  Grid, Avatar, LinearProgress, Collapse, IconButton, Paper, CircularProgress,
  alpha,
} from '@mui/material';
import {
  Close, AccountBalance, Computer, LocalShipping, Bolt, ShoppingCart,
  ExpandMore, ExpandLess, Warning, Assessment, TrendingDown, TrendingUp,
  ErrorOutline, Person, Visibility, Source,
} from '@mui/icons-material';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { analyzeEvent } from '../services/api';

const impactColors = {
  critical: { main: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.3)', label: 'CRITICAL' },
  high:     { main: '#f97316', bg: 'rgba(249,115,22,0.08)', border: 'rgba(249,115,22,0.3)', label: 'HIGH' },
  medium:   { main: '#eab308', bg: 'rgba(234,179,8,0.08)',  border: 'rgba(234,179,8,0.3)',  label: 'MEDIUM' },
  low:      { main: '#22c55e', bg: 'rgba(34,197,94,0.08)',  border: 'rgba(34,197,94,0.3)',  label: 'LOW' },
};

const sectorIcons = {
  Banking:   <AccountBalance />,
  IT:        <Computer />,
  FMCG:      <ShoppingCart />,
  Logistics: <LocalShipping />,
  Energy:    <Bolt />,
};

const getRiskGradient = (level) => {
  const g = {
    critical: 'linear-gradient(135deg,#ef4444,#dc2626)',
    high:     'linear-gradient(135deg,#f97316,#ea580c)',
    medium:   'linear-gradient(135deg,#eab308,#ca8a04)',
    low:      'linear-gradient(135deg,#22c55e,#16a34a)',
  };
  return g[level] || 'linear-gradient(135deg,#6366f1,#8b5cf6)';
};

const EventAnalysisModal = ({ open, onClose, event, darkMode }) => {
  const [loading, setLoading]           = useState(false);
  const [result, setResult]             = useState(null);
  const [error, setError]               = useState(null);
  const [expandedSector, setExpanded]   = useState(null);

  const paperBg       = darkMode ? '#1e293b' : '#ffffff';
  const dialogBg      = darkMode ? '#0f172a' : '#f8fafc';
  const textColor     = darkMode ? '#f1f5f9' : '#0f172a';
  const textSecondary = darkMode ? '#94a3b8' : '#475569';
  const borderColor   = darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const hoverBg       = darkMode ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)';

  useEffect(() => {
    if (!open || !event) return;
    setResult(null);
    setError(null);
    setExpanded(null);
    setLoading(true);
    analyzeEvent(event.id)
      .then(data => {
        if (data.error) setError(data.error);
        else setResult(data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [open, event]);

  const severity = result?.risk_assessment?.severity?.value;
  const severityColor = impactColors[severity]?.main || '#6366f1';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth
      PaperProps={{ sx: { bgcolor: dialogBg, borderRadius: 3, border: `1px solid ${borderColor}`, maxHeight: '90vh' } }}>

      {/* ── Title ── */}
      <DialogTitle sx={{ p: 0 }}>
        <Box sx={{
          p: 2.5, borderBottom: `1px solid ${borderColor}`,
          background: loading || !result
            ? (darkMode ? '#1e293b' : '#ffffff')
            : `linear-gradient(135deg, ${alpha(severityColor, 0.12)} 0%, ${alpha(severityColor, 0.03)} 100%)`,
          borderLeft: result ? `4px solid ${severityColor}` : undefined,
          transition: 'all 0.4s ease',
        }}>
          <Box display="flex" justifyContent="space-between" alignItems="flex-start">
            <Box flex={1} mr={2}>
              <Typography variant="overline" sx={{ color: textSecondary, letterSpacing: 1.5 }}>
                Deep Risk Analysis
              </Typography>
              <Typography variant="h6" fontWeight="700" sx={{ color: textColor, lineHeight: 1.3, mt: 0.3 }}>
                {event?.title || 'Loading…'}
              </Typography>
              <Box display="flex" gap={1} mt={1} flexWrap="wrap">
                {event?.source && (
                  <Chip icon={<Source sx={{ fontSize: 14 }} />} label={event.source} size="small"
                    sx={{ bgcolor: hoverBg, color: textSecondary, border: `1px solid ${borderColor}`, height: 22 }} />
                )}
                {event?.published_at && (
                  <Chip label={new Date(event.published_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    size="small" sx={{ bgcolor: hoverBg, color: textSecondary, border: `1px solid ${borderColor}`, height: 22 }} />
                )}
                {event?.event_type && (
                  <Chip label={event.event_type?.replace('_', ' ')} size="small"
                    sx={{ bgcolor: alpha('#6366f1', 0.1), color: '#6366f1', fontWeight: 700, border: '1px solid rgba(99,102,241,0.3)', height: 22 }} />
                )}
              </Box>
            </Box>
            <IconButton onClick={onClose} size="small" sx={{ color: textSecondary, mt: -0.5 }}>
              <Close />
            </IconButton>
          </Box>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0, overflow: 'auto' }}>
        {/* ── Loading ── */}
        {loading && (
          <Box>
            <LinearProgress sx={{ '& .MuiLinearProgress-bar': { background: 'linear-gradient(90deg,#6366f1,#8b5cf6)' } }} />
            <Box display="flex" flexDirection="column" alignItems="center" justifyContent="center" py={8} gap={2}>
              <CircularProgress size={48} sx={{ color: '#6366f1' }} />
              <Typography variant="body1" sx={{ color: textSecondary }}>Running NLP/ML pipeline…</Typography>
              <Typography variant="caption" sx={{ color: textSecondary }}>
                spaCy → SentenceBERT → XGBoost → SHAP
              </Typography>
            </Box>
          </Box>
        )}

        {/* ── Error ── */}
        {!loading && error && (
          <Box p={4} textAlign="center">
            <Typography color="error" fontWeight="600" gutterBottom>Analysis Failed</Typography>
            <Typography variant="body2" sx={{ color: textSecondary }}>{error}</Typography>
          </Box>
        )}

        {/* ── Results ── */}
        {!loading && result && (
          <Box p={3}>
            {/* Risk Narrative */}
            <Paper elevation={0} sx={{
              p: 2.5, mb: 3, borderRadius: 2,
              bgcolor: alpha(severityColor, 0.06),
              border: `1px solid ${alpha(severityColor, 0.25)}`,
              borderLeft: `4px solid ${severityColor}`,
            }}>
              <Box display="flex" alignItems="center" gap={1} mb={1}>
                <ErrorOutline sx={{ color: severityColor, fontSize: 20 }} />
                <Typography variant="subtitle1" fontWeight="700" sx={{ color: textColor }}>
                  What Is the Risk?
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ color: textColor, lineHeight: 1.8 }}>
                {result.risk_narrative || 'No narrative available.'}
              </Typography>
            </Paper>

            {/* τ ρ δ cards */}
            <Grid container spacing={2} mb={3}>
              {[
                {
                  label: 'Event Type (τ)', icon: <Assessment />,
                  value: result.risk_assessment?.event_type?.value || 'N/A',
                  conf:  result.risk_assessment?.event_type?.confidence || 0,
                  gradient: 'linear-gradient(135deg,#3b82f6,#1d4ed8)',
                },
                {
                  label: 'Severity (ρ)', icon: <Warning />,
                  value: result.risk_assessment?.severity?.value || 'N/A',
                  conf:  result.risk_assessment?.severity?.confidence || 0,
                  gradient: getRiskGradient(severity),
                },
                {
                  label: 'Duration (δ)', icon: <TrendingUp />,
                  value: (result.risk_assessment?.duration?.value || 'N/A').replace('_', ' '),
                  conf:  result.risk_assessment?.duration?.confidence || 0,
                  gradient: 'linear-gradient(135deg,#8b5cf6,#6d28d9)',
                },
              ].map((c, i) => (
                <Grid size={{ xs: 12, sm: 4 }} key={i}>
                  <Paper elevation={0} sx={{
                    p: 2, borderRadius: 2, border: `1px solid ${borderColor}`,
                    bgcolor: paperBg, overflow: 'hidden', position: 'relative',
                  }}>
                    <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: c.gradient }} />
                    <Box display="flex" justifyContent="space-between" alignItems="center" mt={0.5} mb={1}>
                      <Typography variant="caption" sx={{ color: textSecondary, fontWeight: 600, letterSpacing: 0.5 }}>
                        {c.label}
                      </Typography>
                      <Avatar sx={{ width: 28, height: 28, background: c.gradient, boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
                        {React.cloneElement(c.icon, { sx: { fontSize: 14 } })}
                      </Avatar>
                    </Box>
                    <Typography variant="h6" fontWeight="800" sx={{ color: textColor, textTransform: 'capitalize', lineHeight: 1 }}>
                      {c.value}
                    </Typography>
                    <Box mt={1.5}>
                      <Box display="flex" justifyContent="space-between" mb={0.4}>
                        <Typography variant="caption" sx={{ color: textSecondary }}>Confidence</Typography>
                        <Typography variant="caption" fontWeight="700"
                          sx={{ color: c.conf >= 0.7 ? '#22c55e' : c.conf >= 0.4 ? '#f59e0b' : '#ef4444' }}>
                          {(c.conf * 100).toFixed(0)}%
                        </Typography>
                      </Box>
                      <LinearProgress variant="determinate" value={c.conf * 100} sx={{
                        height: 5, borderRadius: 3,
                        bgcolor: darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)',
                        '& .MuiLinearProgress-bar': { background: c.gradient, borderRadius: 3 },
                      }} />
                    </Box>
                  </Paper>
                </Grid>
              ))}
            </Grid>

            {/* ── Sector Breakdown ── */}
            {result.sector_impacts?.length > 0 && (
              <Box mb={3}>
                <Box display="flex" alignItems="center" gap={1} mb={2}>
                  <TrendingDown sx={{ color: '#ef4444', fontSize: 20 }} />
                  <Typography variant="subtitle1" fontWeight="700" sx={{ color: textColor }}>
                    Where Does the Risk Land?
                  </Typography>
                  <Chip label={`${result.sector_impacts.length} sectors`} size="small"
                    sx={{ ml: 'auto', bgcolor: 'rgba(239,68,68,0.1)', color: '#ef4444', fontWeight: 700, height: 22 }} />
                </Box>

                {result.sector_impacts.map((sector, idx) => {
                  const ic = impactColors[sector.impact_level] || impactColors.medium;
                  const isOpen = expandedSector === idx;
                  return (
                    <Paper key={idx} elevation={0} sx={{
                      mb: 1.5, borderRadius: 2,
                      border: `1px solid ${isOpen ? ic.border : borderColor}`,
                      bgcolor: isOpen ? ic.bg : 'transparent',
                      transition: 'all 0.25s ease',
                      '&:hover': { border: `1px solid ${ic.border}`, bgcolor: ic.bg },
                    }}>
                      {/* Sector header — clickable */}
                      <Box sx={{ p: 2, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 1.5 }}
                        onClick={() => setExpanded(isOpen ? null : idx)}>
                        <Avatar sx={{ width: 36, height: 36, bgcolor: ic.bg, color: ic.main }}>
                          {sectorIcons[sector.name] || <Assessment sx={{ fontSize: 18 }} />}
                        </Avatar>
                        <Box flex={1}>
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="subtitle2" fontWeight="700" sx={{ color: textColor }}>
                              {sector.name}
                            </Typography>
                            <Chip label={ic.label} size="small" sx={{
                              bgcolor: ic.bg, color: ic.main, fontWeight: 800,
                              fontSize: '0.6rem', border: `1px solid ${ic.border}`, height: 18, px: 0.5,
                            }} />
                          </Box>
                          {!isOpen && (
                            <Typography variant="caption" sx={{ color: textSecondary, display: 'block', mt: 0.2 }}>
                              {sector.pain_points?.[0] || 'Click to expand'}
                            </Typography>
                          )}
                        </Box>
                        <IconButton size="small" sx={{ color: textSecondary, ml: 'auto' }}>
                          {isOpen ? <ExpandLess /> : <ExpandMore />}
                        </IconButton>
                      </Box>

                      <Collapse in={isOpen}>
                        <Box sx={{ px: 2, pb: 2.5 }}>
                          <Divider sx={{ mb: 2, borderColor }} />

                          {/* "What this means" */}
                          <Box sx={{ p: 1.5, mb: 2, borderRadius: 1.5, bgcolor: darkMode ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }}>
                            <Typography variant="caption" fontWeight="700" sx={{ color: ic.main, letterSpacing: 0.5 }}>
                              WHAT THIS MEANS
                            </Typography>
                            <Typography variant="body2" sx={{ color: textColor, lineHeight: 1.7, mt: 0.5 }}>
                              {sector.risk_narrative}
                            </Typography>
                          </Box>

                          {/* Pain points */}
                          <Typography variant="caption" fontWeight="700" sx={{ color: textSecondary, letterSpacing: 0.5 }}>
                            KEY RISK AREAS
                          </Typography>
                          <Box display="flex" flexWrap="wrap" gap={0.8} mt={0.8} mb={2}>
                            {sector.pain_points?.map((p, i) => (
                              <Chip key={i} label={p} size="small" variant="outlined"
                                sx={{ borderColor: ic.border, color: textColor, fontSize: '0.72rem' }} />
                            ))}
                          </Box>

                          {/* Stocks affected */}
                          {sector.stocks_affected && (
                            <Box sx={{ p: 1.5, borderRadius: 1.5, border: `1px solid ${ic.border}`, bgcolor: alpha(ic.main, 0.04) }}>
                              <Typography variant="caption" fontWeight="700" sx={{ color: textSecondary, letterSpacing: 0.5 }}>
                                POTENTIALLY AFFECTED
                              </Typography>
                              <Typography variant="body2" sx={{ color: ic.main, fontWeight: 700, mt: 0.3 }}>
                                {sector.stocks_affected}
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Collapse>
                    </Paper>
                  );
                })}
              </Box>
            )}

            {/* ── NLP + SHAP side by side ── */}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 5 }}>
                <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: `1px solid ${borderColor}`, bgcolor: paperBg, height: '100%' }}>
                  <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                    <Person sx={{ color: '#6366f1', fontSize: 18 }} />
                    <Typography variant="subtitle2" fontWeight="700" sx={{ color: textColor }}>NLP Extraction</Typography>
                  </Box>
                  <Typography variant="caption" sx={{ color: textSecondary }}>Actors</Typography>
                  <Box display="flex" flexWrap="wrap" gap={0.7} mt={0.5} mb={1.5}>
                    {result.nlp_tuples?.actors?.length > 0
                      ? result.nlp_tuples.actors.map((a, i) => (
                          <Chip key={i} label={a} size="small"
                            sx={{ bgcolor: alpha('#6366f1', 0.1), color: '#6366f1', fontWeight: 600, border: '1px solid rgba(99,102,241,0.3)', fontSize: '0.72rem' }} />
                        ))
                      : <Typography variant="caption" sx={{ color: textSecondary, fontStyle: 'italic' }}>None detected</Typography>
                    }
                  </Box>
                  <Typography variant="caption" sx={{ color: textSecondary }}>Actions</Typography>
                  <Box display="flex" flexWrap="wrap" gap={0.7} mt={0.5}>
                    {result.nlp_tuples?.actions?.length > 0
                      ? result.nlp_tuples.actions.map((a, i) => (
                          <Chip key={i} label={a} size="small"
                            sx={{ bgcolor: alpha('#8b5cf6', 0.1), color: '#8b5cf6', fontWeight: 600, border: '1px solid rgba(139,92,246,0.3)', fontSize: '0.72rem' }} />
                        ))
                      : <Typography variant="caption" sx={{ color: textSecondary, fontStyle: 'italic' }}>None detected</Typography>
                    }
                  </Box>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, sm: 7 }}>
                <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: `1px solid ${borderColor}`, bgcolor: paperBg, height: '100%' }}>
                  <Box display="flex" alignItems="center" gap={1} mb={1.5}>
                    <Visibility sx={{ color: '#22c55e', fontSize: 18 }} />
                    <Typography variant="subtitle2" fontWeight="700" sx={{ color: textColor }}>SHAP Feature Drivers</Typography>
                  </Box>
                  {result.explainability?.top_features?.length > 0 ? (
                    <ResponsiveContainer width="100%" height={170}>
                      <BarChart
                        data={result.explainability.top_features.map(f => ({
                          name: f.name.length > 16 ? f.name.slice(0, 16) + '…' : f.name,
                          value: parseFloat(f.shap_value.toFixed(4)),
                        }))}
                        layout="vertical" margin={{ top: 0, right: 20, left: 90, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={borderColor} />
                        <XAxis type="number" tick={{ fontSize: 10, fill: textSecondary }} />
                        <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: textSecondary }} width={85} />
                        <RechartsTooltip contentStyle={{ backgroundColor: paperBg, color: textColor, border: `1px solid ${borderColor}`, borderRadius: 8 }} />
                        <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                          {result.explainability.top_features.map((_, i) => (
                            <Cell key={i} fill={['#6366f1','#8b5cf6','#a78bfa','#c4b5fd','#ddd6fe'][i] || '#6366f1'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <Typography variant="caption" sx={{ color: textSecondary }}>No SHAP data available.</Typography>
                  )}
                </Paper>
              </Grid>
            </Grid>
          </Box>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EventAnalysisModal;
