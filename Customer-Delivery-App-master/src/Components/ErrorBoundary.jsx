import React from 'react';
import { Box, Button, Typography, Container, Paper, Stack } from '@mui/material';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';
import { clearCacheAndReload, softReset, getCacheStats } from '../utils/cacheManager';

/**
 * Error Boundary Component
 * Catches JavaScript errors anywhere in the component tree
 * Displays a user-friendly error message with recovery options
 */
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            hasError: false,
            error: null,
            errorInfo: null,
            errorCount: 0
        };
    }

    static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI
        return { hasError: true };
    }

    componentDidCatch(error, errorInfo) {
        // Log error details to console
        console.error('🚨 Error Boundary caught an error:', error);
        console.error('🚨 Error Info:', errorInfo);

        // Update state with error details
        this.setState(prevState => ({
            error,
            errorInfo,
            errorCount: prevState.errorCount + 1
        }));

        // Log cache stats for debugging
        const cacheStats = getCacheStats();
        console.log('📊 Cache Stats:', cacheStats);

        // If error count is high, might indicate a persistent issue
        if (this.state.errorCount >= 3) {
            console.warn('⚠️ Multiple errors detected, cache might be corrupted');
        }
    }

    handleReload = () => {
        console.log('🔄 User initiated reload');
        window.location.reload();
    };

    handleSoftReset = () => {
        console.log('🔄 User initiated soft reset (clear redux-persist only)');
        softReset();
    };

    handleClearCacheAndReload = () => {
        console.log('🧹 User initiated full cache clear and reload');
        clearCacheAndReload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <Box
                    sx={{
                        minHeight: '100vh',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        padding: 2
                    }}
                >
                    <Container maxWidth="sm">
                        <Paper
                            elevation={8}
                            sx={{
                                padding: 4,
                                borderRadius: 3,
                                textAlign: 'center',
                                background: 'rgba(255, 255, 255, 0.95)',
                                backdropFilter: 'blur(10px)'
                            }}
                        >
                            <ErrorOutlineIcon
                                sx={{
                                    fontSize: 80,
                                    color: '#f44336',
                                    marginBottom: 2,
                                    animation: 'pulse 2s ease-in-out infinite',
                                    '@keyframes pulse': {
                                        '0%, 100%': {
                                            opacity: 1,
                                            transform: 'scale(1)'
                                        },
                                        '50%': {
                                            opacity: 0.7,
                                            transform: 'scale(1.05)'
                                        }
                                    }
                                }}
                            />

                            <Typography
                                variant="h4"
                                gutterBottom
                                sx={{
                                    fontWeight: 700,
                                    color: '#333',
                                    marginBottom: 2
                                }}
                            >
                                Oops! Something went wrong
                            </Typography>

                            <Typography
                                variant="body1"
                                sx={{
                                    color: '#666',
                                    marginBottom: 3,
                                    lineHeight: 1.6
                                }}
                            >
                                We encountered an unexpected error. Don't worry, your data is safe.
                                Try one of the options below to get back on track.
                            </Typography>

                            {/* Show error details in development mode */}
                            {process.env.NODE_ENV === 'development' && this.state.error && (
                                <Paper
                                    sx={{
                                        padding: 2,
                                        marginBottom: 3,
                                        backgroundColor: '#fff3e0',
                                        textAlign: 'left',
                                        maxHeight: 200,
                                        overflow: 'auto'
                                    }}
                                >
                                    <Typography
                                        variant="caption"
                                        component="div"
                                        sx={{
                                            fontFamily: 'monospace',
                                            fontSize: '0.75rem',
                                            color: '#e65100',
                                            whiteSpace: 'pre-wrap',
                                            wordBreak: 'break-word'
                                        }}
                                    >
                                        <strong>Error:</strong> {this.state.error.toString()}
                                        {this.state.errorInfo && (
                                            <>
                                                <br /><br />
                                                <strong>Component Stack:</strong>
                                                {this.state.errorInfo.componentStack}
                                            </>
                                        )}
                                    </Typography>
                                </Paper>
                            )}

                            <Stack spacing={2}>
                                {/* Primary action - Simple reload */}
                                <Button
                                    variant="contained"
                                    size="large"
                                    startIcon={<RefreshIcon />}
                                    onClick={this.handleReload}
                                    sx={{
                                        background: 'linear-gradient(45deg, #667eea 30%, #764ba2 90%)',
                                        color: 'white',
                                        padding: '12px 24px',
                                        fontSize: '1rem',
                                        fontWeight: 600,
                                        textTransform: 'none',
                                        borderRadius: 2,
                                        boxShadow: '0 4px 12px rgba(102, 126, 234, 0.4)',
                                        '&:hover': {
                                            background: 'linear-gradient(45deg, #764ba2 30%, #667eea 90%)',
                                            boxShadow: '0 6px 16px rgba(102, 126, 234, 0.6)',
                                            transform: 'translateY(-2px)',
                                            transition: 'all 0.3s ease'
                                        }
                                    }}
                                >
                                    Reload App
                                </Button>

                                {/* Secondary action - Clear app data only */}
                                <Button
                                    variant="outlined"
                                    size="large"
                                    startIcon={<RefreshIcon />}
                                    onClick={this.handleSoftReset}
                                    sx={{
                                        borderColor: '#667eea',
                                        color: '#667eea',
                                        padding: '12px 24px',
                                        fontSize: '0.95rem',
                                        fontWeight: 600,
                                        textTransform: 'none',
                                        borderRadius: 2,
                                        borderWidth: 2,
                                        '&:hover': {
                                            borderColor: '#764ba2',
                                            color: '#764ba2',
                                            backgroundColor: 'rgba(102, 126, 234, 0.05)',
                                            borderWidth: 2,
                                            transform: 'translateY(-2px)',
                                            transition: 'all 0.3s ease'
                                        }
                                    }}
                                >
                                    Clear App Data & Reload
                                </Button>

                                {/* Tertiary action - Full cache clear */}
                                <Button
                                    variant="text"
                                    size="medium"
                                    startIcon={<DeleteSweepIcon />}
                                    onClick={this.handleClearCacheAndReload}
                                    sx={{
                                        color: '#999',
                                        padding: '8px 16px',
                                        fontSize: '0.875rem',
                                        fontWeight: 500,
                                        textTransform: 'none',
                                        '&:hover': {
                                            color: '#f44336',
                                            backgroundColor: 'rgba(244, 67, 54, 0.05)'
                                        }
                                    }}
                                >
                                    Clear All Cache & Reload
                                </Button>
                            </Stack>

                            <Typography
                                variant="caption"
                                sx={{
                                    display: 'block',
                                    marginTop: 3,
                                    color: '#999',
                                    fontSize: '0.75rem'
                                }}
                            >
                                If the problem persists, please contact support
                            </Typography>
                        </Paper>
                    </Container>
                </Box>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
