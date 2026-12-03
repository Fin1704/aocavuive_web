import type { CSSProperties } from 'react'
import './ocean.css'

export default function AuthOcean() {
	return (
		<div className='auth-ocean' aria-hidden='true'>
			<div className='auth-ocean__reef' />
			<div className='auth-ocean__shade' />
			{Array.from({ length: 16 }, (_, i) => (
				<span
					key={i}
					className='auth-ocean__bubble'
					style={{
						left: `${3 + ((i * 19) % 94)}%`,
						'--size': `${8 + ((i * 7) % 23)}px`,
						'--duration': `${14 + (i % 7) * 2}s`,
						'--delay': `${-i * 3}s`,
					} as CSSProperties}
				/>
			))}
		</div>
	)
}
