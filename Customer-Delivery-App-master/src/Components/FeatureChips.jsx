import React from 'react';
import { Box, Typography, keyframes, styled } from '@mui/material';
import BoltIcon from '@mui/icons-material/Bolt';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import PaymentsIcon from '@mui/icons-material/Payments';

const scroll = keyframes`
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
`;

const shine = keyframes`
  0% { background-position: -100% 50%; }
  100% { background-position: 200% 50%; }
`;

// Outer container hides overflow
const MarqueeContainer = styled(Box)(({ theme }) => ({
    width: '100%',
    overflow: 'hidden',
    padding: '10px 0',
    maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
    WebkitMaskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
}));

// Inner track moves
const MarqueeTrack = styled(Box)(({ theme }) => ({
    display: 'flex',
    gap: '12px',
    width: 'max-content',
    animation: `${scroll} 50s linear infinite`,
    '&:hover': {
        animationPlayState: 'paused',
    }
}));

const StyledChip = styled(Box)(({ theme, bgcolor }) => ({
    background: bgcolor || 'linear-gradient(135deg, #f0f0f0 0%, #ffffff 100%)',
    borderRadius: '20px',
    padding: '8px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
    border: '1px solid rgba(0,0,0,0.03)',
    whiteSpace: 'nowrap',
    position: 'relative',
    overflow: 'hidden',
    transition: 'transform 0.2s, box-shadow 0.2s',

    '&:hover': {
        transform: 'translateY(-2px)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
    },

    // Shine effect overlay
    '&::after': {
        content: '""',
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
        backgroundSize: '200% 100%',
        animation: `${shine} 4s infinite linear`,
        pointerEvents: 'none',
    }
}));

const FeatureChips = () => {
    const chips = [
        {
            label: 'No Surge Fee',
            icon: <BoltIcon sx={{ fontSize: 18, color: '#FFD700' }} />,
            bg: 'linear-gradient(135deg, #FFFB E6 0%, #FFF5CC 100%)',
            color: '#997B00'
        },
        {
            label: 'Priority Support',
            icon: <SupportAgentIcon sx={{ fontSize: 18, color: '#4CAF50' }} />,
            bg: 'linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%)',
            color: '#2E7D32'
        },
        {
            label: 'Fair Pricing',
            icon: <LocalOfferIcon sx={{ fontSize: 18, color: '#2196F3' }} />,
            bg: 'linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%)',
            color: '#1565C0'
        },
        {
            label: 'No Handling Fee',
            icon: <PaymentsIcon sx={{ fontSize: 18, color: '#9C27B0' }} />,
            bg: 'linear-gradient(135deg, #F3E5F5 0%, #E1BEE7 100%)',
            color: '#7B1FA2'
        },
        // Add more interesting ones to make the list longer and varied
        {
            label: 'Lightning Fast',
            icon: <BoltIcon sx={{ fontSize: 18, color: '#ff5722' }} />,
            bg: 'linear-gradient(135deg, #fbe9e7 0%, #ffccbc 100%)',
            color: '#bf360c'
        },
        {
            label: 'Secure Payment',
            icon: <PaymentsIcon sx={{ fontSize: 18, color: '#009688' }} />,
            bg: 'linear-gradient(135deg, #e0f2f1 0%, #b2dfdb 100%)',
            color: '#00695c'
        }
    ];

    // Duplicate items for seamless loop
    const marqueeItems = [...chips, ...chips, ...chips, ...chips]; // Repeat 4 times to ensure it covers wide screens easily

    return (
        <Box sx={{ width: '100%', maxWidth: 1200, mx: 'auto', px: { xs: 0, sm: 3 }, mb: 2 }}>
            <MarqueeContainer>
                <MarqueeTrack>
                    {marqueeItems.map((chip, index) => (
                        <StyledChip
                            key={index}
                            bgcolor={chip.bg}
                        >
                            {chip.icon}
                            <Typography sx={{
                                fontSize: '12px',
                                fontWeight: 700,
                                color: chip.color,
                                letterSpacing: '0.3px',
                                textTransform: 'uppercase'
                            }}>
                                {chip.label}
                            </Typography>
                        </StyledChip>
                    ))}
                </MarqueeTrack>
            </MarqueeContainer>
        </Box>
    );
};

export default FeatureChips;
