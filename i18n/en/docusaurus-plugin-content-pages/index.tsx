import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import HomeBadges from '@site/src/components/HomeBadges';
import HomeFeatures, {type HomeFeatureItem} from '@site/src/components/HomeFeatures';
import StructuredData from '@site/src/components/StructuredData';
import ContributorsSVG from '@site/static/img/contributors.svg';
import Layout from '@theme/Layout';

const HOME_STRUCTURED_DATA = {
    '@context': 'https://schema.org',
    '@graph': [
        {
            '@type': 'WebSite',
            name: 'GoFrame Documentation',
            alternateName: 'GoFrame',
            url: 'https://goframe.org/en',
            inLanguage: 'en-US',
            description:
                'GoFrame is a modular, high-performance, enterprise-grade Go framework offering rich components for full projects or standalone use.',
            publisher: {
                '@type': 'Organization',
                name: 'GoFrame',
                url: 'https://goframe.org',
                logo: {
                    '@type': 'ImageObject',
                    url: 'https://goframe.org/img/logo2.png',
                },
            },
            potentialAction: {
                '@type': 'SearchAction',
                target: 'https://goframe.org/en/search?q={search_term_string}',
                'query-input': 'required name=search_term_string',
            },
        },
        {
            '@type': 'SoftwareApplication',
            name: 'GoFrame',
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Linux, macOS, Windows',
            programmingLanguage: 'Go',
            url: 'https://goframe.org/en',
            codeRepository: 'https://github.com/gogf/gf',
            license: 'https://github.com/gogf/gf/blob/master/LICENSE',
            description:
                'GoFrame is a modular, high-performance, enterprise-grade Go framework with ORM, Web Server, Microservices, OpenTelemetry Observability, and CLI code generation.',
        },
    ],
};

function HomepageHeader() {
    const githubImage = useBaseUrl('/img/github.svg');
    return (
        <header>
            <div className="container logo-container">
                <div>
                    <img src='/img/logo_full.png' alt='GoFrame' className='logo' />
                    <HomeBadges ariaLabel="GoFrame project status badges" />
                </div>

                <div className="container mt-5 text-left">
                    <p>
                        GoFrame is a modular, high-performance, enterprise-grade Go framework,
                        offering rich components for full projects or standalone use.
                        Whether building a small or large project, or developing a Golang library, 
                        GoFrame boosts efficiency with powerful, ready-to-use tools. Its rich documentation, 
                        detailed comments, and active community make it easy for teams to adopt and grow quickly.
                    </p>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 mt-6">
                    <div className="flex justify-center md:justify-end">
                        <Link className="button button--primary button--md"
                            to="/quick/install" style={{ width: '200px' }}>
                            Quick Start →
                        </Link>
                    </div>

                    <div className="flex md:justify-start justify-center">
                        <Link className="button button--secondary button--md hover:bg-gray-200"
                            to="https://github.com/gogf/gf" style={{
                                width: '200px',
                                paddingLeft: '50px',
                                backgroundImage: `url(${githubImage})`,
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: '45px center',
                            }}>
                            GitHub →
                        </Link>
                    </div>
                </div>
            </div>
        </header>
    );
}

const HOME_FEATURES: HomeFeatureItem[] = [
    {
        icon: 'engineering',
        title: 'Comprehensive Engineering',
        description:
            'Built on years of experience, covering project setup to code organization, ensuring efficient and stable delivery.',
    },
    {
        icon: 'outOfBox',
        title: 'Out Of Box',
        description:
            'Offers components like database, cache, validation, and logging, supporting enterprise application development.',
    },
    {
        icon: 'performance',
        title: 'Outstanding Performance',
        description:
            'Efficiently handles high-concurrency requests with optimized algorithms and data structures, ensuring faster operations.',
    },
    {
        icon: 'crossPlatform',
        title: 'Cross-Platform',
        description:
            'Provides excellent cross-platform compatibility, running seamlessly on Windows, Linux, and Mac OS, ensuring versatility.',
    },
    {
        icon: 'looseCoupling',
        title: 'Loose Coupling',
        description:
            'Independent modules with clear interfaces enable easy modification, enhancing flexibility and stability.',
    },
    {
        icon: 'scalability',
        title: 'High Scalability',
        description:
            'Flexible interface design enables developers to easily add features, integrate modules, and use third-party libraries to meet business needs.',
    },
    {
        icon: 'documentation',
        title: 'Comprehensive Documentation',
        description:
            'Provides detailed documentation covering from basic usage to advanced features, offering clear and thorough references for developers.',
    },
    {
        icon: 'community',
        title: 'Active Community Support',
        description:
            'A vibrant community where members collaborate, share resources, and provide timely support to developers.',
    },
    {
        icon: 'configuration',
        title: 'Convenient Configuration',
        description:
            'Flexible configuration management supports formats, environments, and dynamic loading, improving development ease.',
    },
    {
        icon: 'errorHandling',
        title: 'Robust Error Handling',
        description:
            'Clearly captures, categorizes, and reports errors, helping developers locate issues and improve program stability.',
    },
    {
        icon: 'validation',
        title: 'Input Validation and Filtering',
        description:
            'Built-in validation and filtering prevent malicious inputs like SQL injection and XSS attacks effectively.',
    },
    {
        icon: 'codeGen',
        title: 'Code Generation Toolchain',
        description:
            'Efficient code generation toolchain boosts development, reduces repetitive tasks, and ensures code consistency.',
    },
    {
        icon: 'apiDoc',
        title: 'Automated API Documentation',
        description:
            'Generates clear API documentation from code, reducing manual work and ensuring accuracy and synchronization.',
    },
    {
        icon: 'webMicroservice',
        title: 'Web & Microservice Development',
        description:
            'Provides powerful tools to efficiently build stable, high-performance, and scalable web applications and microservices.',
    },
    {
        icon: 'observability',
        title: 'OpenTelemetry Observability',
        description:
            'Tracks application metrics and behaviors, offering insights to optimize performance and reliability for developers.',
    },
];

function Features() {
    return (
        <HomeFeatures
            title="Features"
            subtitle="A powerful framework for faster, easier, and more efficient project development."
            items={HOME_FEATURES}
            moreLabel="Learn More →"
            moreTo="/docs/cli"
        />
    );
}

function Users() {
    return (
        <section>
            <div className="container mt-20">
                <h1 className="text-center largest font-bold">
                    Users
                </h1>
                <div className="text-center mb-10">
                Here are part of our users. If your company or product is using GoFrame, feel free to contact us.
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.tencent.com/" target="_blank">Tencent</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.antfin.com/" target="_blank">Ant Finacial</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.zte.com.cn/china/" target="_blank">ZTE</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.vivo.com/" target="_blank">VIVO</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://igg.com/" target="_blank">IGG</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.ximalaya.com/" target="_blank">XiMaLaYa</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.37.com/" target="_blank">37 Games</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.medlinker.com/" target="_blank">Medlinker</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.zybang.com/" target="_blank">ZYBang</a>
                    </div>
                    <div className="card p-5 box-border text-center">
                        <a href="https://www.leyoujia.com/" target="_blank">LeYouJia</a>
                    </div>
                </div>
            </div>
        </section>
    );
}

function Contributors() {
    return (
        <section>
            <div className="container mt-20">
                <h1 className="text-center largest font-bold">
                    Contributors
                </h1>
                <div className="text-center mb-5">
                    💖Thanks to all the contributors who made GoFrame possible💖
                </div>
                <div className="contributors text-center">
                    {
                        isMobileDevice() ? (
                            <a href="https://github.com/gogf/gf/graphs/contributors" target="_blank">
                                <img src={'/img/contributors.svg'} alt="GoFrame Contributors" />
                            </a>) : (
                            <ContributorsSVG title="GoFrame Contributors" />
                        )}
                </div>
            </div>
        </section>
    )
}

function isMobileDevice() {
    if (typeof navigator !== 'undefined') {
        return /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }
    return false;
}

export default function Home(): JSX.Element {
    return (
        <Layout>
            <StructuredData data={HOME_STRUCTURED_DATA} />
            <HomepageHeader />
            <Features />
            <Users />
            <Contributors />
            <div className="mt-20"></div>
        </Layout>
    );
}
